import type { Dispatcher } from "undici";
import type { CaptchaSolver } from "./captcha/solver.js";
import { HearComposer } from "./composer/hear.js";
import { MessageContext } from "./contexts/message.js";
import { Shard, type GatewayEvents } from "./gateway/shard.js";
import { RestClient } from "./rest/client.js";
import { Routes } from "./rest/routes.js";
import { User } from "./structures/user.js";
import type { RawMessage, RawReady, RawUser } from "./types/api.js";
import type { GatewayEventName } from "./types/constants.js";
import type { SuperProperties } from "./utils/super-properties.js";

export interface ClientOptions {
  token: string;
  userAgent?: string;
  superProperties?: SuperProperties;
  locale?: string;
  
  compress?: boolean;
  capabilities?: number;
  presence?: {
    status?: "online" | "idle" | "dnd" | "invisible";
    since?: number;
    activities?: unknown[];
    afk?: boolean;
  };
  autoReconnect?: boolean;
  
  dispatcher?: Dispatcher;
  
  proxyUrl?: () => string | undefined;
  extraHeaders?: Record<string, string>;
  
  captchaSolver?: CaptchaSolver;
}

interface ClientEvents {
  ready: User;
  raw: { event: GatewayEventName; data: unknown };
  message: MessageContext;
  error: unknown;
  debug: string;
  close: { code: number; reason: string; willReconnect: boolean };
}

export class Client extends HearComposer<MessageContext> {
  readonly rest: RestClient;
  readonly shard: Shard;
  user: User | null = null;

  private readonly listeners = new Map<
    keyof ClientEvents,
    Set<(payload: unknown) => void | Promise<void>>
  >();

  constructor(private readonly options: ClientOptions) {
    super();
    this.rest = new RestClient({
      token: options.token,
      userAgent: options.userAgent,
      superProperties: options.superProperties,
      locale: options.locale,
      dispatcher: options.dispatcher,
      proxyUrl: options.proxyUrl,
      headers: options.extraHeaders,
      captchaSolver: options.captchaSolver,
    });
    this.shard = new Shard({
      token: options.token,
      superProperties: options.superProperties,
      capabilities: options.capabilities,
      compress: options.compress,
      presence: options.presence,
      autoReconnect: options.autoReconnect,
    });
    this.wireShard();
  }

  on<K extends keyof ClientEvents>(
    event: K,
    listener: (payload: ClientEvents[K]) => void | Promise<void>,
  ): this {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as (payload: unknown) => void | Promise<void>);
    return this;
  }

  private async emit<K extends keyof ClientEvents>(
    event: K,
    payload: ClientEvents[K],
  ): Promise<void> {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) {
      try {
        await fn(payload);
      } catch (err) {
        if (event !== "error") void this.emit("error", err);
      }
    }
  }

  async start(): Promise<User> {
    await this.shard.connect();
    return new Promise<User>((resolve, reject) => {
      const onReady = (u: User): void => {
        this.off("error", onError);
        resolve(u);
      };
      const onError = (err: unknown): void => {
        this.off("ready", onReady);
        reject(err);
      };
      this.once("ready", onReady);
      this.once("error", onError);
    });
  }

  async stop(): Promise<void> {
    await this.shard.destroy();
  }

  once<K extends keyof ClientEvents>(
    event: K,
    listener: (payload: ClientEvents[K]) => void | Promise<void>,
  ): this {
    const wrap = async (payload: ClientEvents[K]): Promise<void> => {
      this.off(event, wrap);
      await listener(payload);
    };
    return this.on(event, wrap);
  }

  off<K extends keyof ClientEvents>(
    event: K,
    listener: (payload: ClientEvents[K]) => void | Promise<void>,
  ): this {
    this.listeners
      .get(event)
      ?.delete(listener as (payload: unknown) => void | Promise<void>);
    return this;
  }

  async fetchSelf(): Promise<User> {
    const raw = await this.rest.get<RawUser>(Routes.userMe());
    this.user = new User(raw);
    return this.user;
  }

  waitFor<K extends keyof ClientEvents>(
    event: K,
    opts: {
      filter?: (payload: ClientEvents[K]) => boolean | Promise<boolean>;
      timeoutMs?: number;
    } = {},
  ): Promise<ClientEvents[K]> {
    return new Promise<ClientEvents[K]>((resolve, reject) => {
      let timer: NodeJS.Timeout | null = null;
      const listener = async (payload: ClientEvents[K]): Promise<void> => {
        try {
          if (opts.filter && !(await opts.filter(payload))) return;
        } catch (err) {
          this.off(event, listener);
          if (timer) clearTimeout(timer);
          reject(err);
          return;
        }
        this.off(event, listener);
        if (timer) clearTimeout(timer);
        resolve(payload);
      };
      this.on(event, listener);
      if (opts.timeoutMs) {
        timer = setTimeout(() => {
          this.off(event, listener);
          reject(new Error(`waitFor("${String(event)}") timed out`));
        }, opts.timeoutMs);
      }
    });
  }

  private wireShard(): void {
    this.shard.on("ready", (data: unknown) => {
      const ready = data as RawReady;
      this.user = new User(ready.user);
      void this.emit("ready", this.user);
    });

    this.shard.on("dispatch", (payload: GatewayEvents["dispatch"]) => {
      const { event, data } = payload;
      void this.emit("raw", { event, data });

      if (event === "MESSAGE_CREATE") {
        const ctx = new MessageContext(this, data as RawMessage);
        
        void this.emit("message", ctx);
        void this.run(ctx).catch((err) => void this.emit("error", err));
      }
    });

    this.shard.on("error", (err: unknown) => void this.emit("error", err));
    this.shard.on("debug", (msg: string) => void this.emit("debug", msg));
    this.shard.on("close", (info: GatewayEvents["close"]) =>
      void this.emit("close", info),
    );
  }
}
