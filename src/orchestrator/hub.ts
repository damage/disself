import { Client, type ClientOptions } from "../client.js";
import type { CaptchaSolver } from "../captcha/solver.js";
import type { ProxyPool } from "../proxy/pool.js";
import { BuildNumberFetcher } from "../utils/build-number.js";
import {
  DEFAULT_SUPER_PROPERTIES,
  type SuperProperties,
} from "../utils/super-properties.js";
import type { Dispatcher } from "undici";

export interface AccountSpec {
  token: string;
  
  superProperties?: Partial<SuperProperties>;
  
  proxyUrl?: string;
}

export interface HubOptions {
  accounts: AccountSpec[];
  
  proxyPool?: ProxyPool;
  
  captchaSolver?: CaptchaSolver;
  
  autoBuildNumber?: boolean;
  
  baseOptions?: Partial<ClientOptions>;
}

export interface ManagedClient {
  spec: AccountSpec;
  client: Client;
  started: boolean;
}

export class Hub {
  readonly clients: ManagedClient[] = [];
  private buildFetcher: BuildNumberFetcher | null = null;
  private buildTimer: NodeJS.Timeout | null = null;

  constructor(private readonly opts: HubOptions) {
    if (opts.autoBuildNumber !== false) {
      this.buildFetcher = new BuildNumberFetcher();
    }
  }

  async init(): Promise<void> {
    const buildNumber = await this.maybeFetchBuildNumber();
    if (this.opts.proxyPool) {
      this.opts.proxyPool.startPeriodicCheck();
      await this.opts.proxyPool.checkAll();
    }

    for (const spec of this.opts.accounts) {
      const proxyUrl = spec.proxyUrl ?? this.assignProxy();
      const dispatcher = this.findDispatcher(proxyUrl);

      const sp: SuperProperties = {
        ...DEFAULT_SUPER_PROPERTIES,
        ...(spec.superProperties ?? {}),
        ...(buildNumber ? { client_build_number: buildNumber } : {}),
      };

      const client = new Client({
        token: spec.token,
        superProperties: sp,
        dispatcher,
        captchaSolver: this.opts.captchaSolver,
        ...this.opts.baseOptions,
      });
      this.clients.push({ spec, client, started: false });
    }
  }

  async start(jitterMs: [number, number] = [500, 3000]): Promise<void> {
    for (const m of this.clients) {
      if (m.started) continue;
      const wait = jitterMs[0] + Math.random() * (jitterMs[1] - jitterMs[0]);
      await new Promise((r) => setTimeout(r, wait));
      try {
        await m.client.start();
        m.started = true;
      } catch (err) {

        console.error(`[hub] start failed for token ending ${m.spec.token.slice(-6)}:`, err);
      }
    }
    if (this.buildFetcher) this.startBuildRotation();
  }

  async stop(): Promise<void> {
    if (this.buildTimer) clearInterval(this.buildTimer);
    this.buildTimer = null;
    await Promise.all(this.clients.map((m) => m.client.stop()));
    if (this.opts.proxyPool) this.opts.proxyPool.stopPeriodicCheck();
  }

  async refreshBuildNumber(): Promise<number | null> {
    if (!this.buildFetcher) return null;
    const n = await this.buildFetcher.refresh();
    for (const m of this.clients) {
      const sp = { ...DEFAULT_SUPER_PROPERTIES, client_build_number: n };
      m.client.rest.setSuperProperties(sp);
    }
    return n;
  }

  private async maybeFetchBuildNumber(): Promise<number | undefined> {
    if (!this.buildFetcher) return undefined;
    try {
      return await this.buildFetcher.get();
    } catch {
      return undefined;
    }
  }

  private startBuildRotation(): void {
    if (this.buildTimer || !this.buildFetcher) return;
    
    this.buildTimer = setInterval(
      () => {
        void this.refreshBuildNumber();
      },
      6 * 60 * 60 * 1000,
    );
  }

  private assignProxy(): string | undefined {
    const pool = this.opts.proxyPool;
    if (!pool) return undefined;
    const p = pool.next();
    return p?.entry.url;
  }

  private findDispatcher(proxyUrl: string | undefined): Dispatcher | undefined {
    if (!proxyUrl || !this.opts.proxyPool) return undefined;
    return this.opts.proxyPool.findByUrl(proxyUrl)?.dispatcher;
  }
}
