import { ProxyAgent, request, type Dispatcher } from "undici";

export interface ProxyEntry {
  
  url: string;
  
  meta?: Record<string, unknown>;
}

export interface PooledProxy {
  entry: ProxyEntry;
  dispatcher: Dispatcher;
  healthy: boolean;
  lastCheck: number;
  failures: number;
}

export interface ProxyPoolOptions {
  proxies: (ProxyEntry | string)[];
  
  healthCheckUrl?: string;
  
  healthCheckTimeoutMs?: number;
  
  failureThreshold?: number;
  
  recheckIntervalMs?: number;
}

export class ProxyPool {
  private pool: PooledProxy[] = [];
  private cursor = 0;
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly opts: ProxyPoolOptions) {
    for (const p of opts.proxies) {
      const entry: ProxyEntry = typeof p === "string" ? { url: p } : p;
      this.pool.push({
        entry,
        dispatcher: new ProxyAgent({ uri: entry.url }),
        healthy: true,
        lastCheck: 0,
        failures: 0,
      });
    }
  }

  size(): number {
    return this.pool.length;
  }

  healthyCount(): number {
    return this.pool.filter((p) => p.healthy).length;
  }

  findByUrl(url: string): PooledProxy | undefined {
    return this.pool.find((p) => p.entry.url === url);
  }

  next(): PooledProxy | null {
    if (this.pool.length === 0) return null;
    for (let i = 0; i < this.pool.length; i++) {
      const idx = (this.cursor + i) % this.pool.length;
      const candidate = this.pool[idx]!;
      if (candidate.healthy) {
        this.cursor = (idx + 1) % this.pool.length;
        return candidate;
      }
    }
    return null;
  }

  reportFailure(p: PooledProxy): void {
    p.failures++;
    if (p.failures >= (this.opts.failureThreshold ?? 3)) p.healthy = false;
  }

  reportSuccess(p: PooledProxy): void {
    p.failures = 0;
    p.healthy = true;
  }

  async checkAll(): Promise<void> {
    await Promise.all(this.pool.map((p) => this.check(p)));
  }

  private async check(p: PooledProxy): Promise<void> {
    const url = this.opts.healthCheckUrl ?? "https://discord.com/api/v9/gateway";
    const timeout = this.opts.healthCheckTimeoutMs ?? 8000;
    try {
      const res = await Promise.race([
        request(url, { method: "GET", dispatcher: p.dispatcher }),
        new Promise<never>((_, rej) =>
          setTimeout(() => rej(new Error("timeout")), timeout),
        ),
      ]);
      
      await res.body.dump();
      this.reportSuccess(p);
    } catch {
      this.reportFailure(p);
    } finally {
      p.lastCheck = Date.now();
    }
  }

  startPeriodicCheck(): void {
    if (this.timer) return;
    const interval = this.opts.recheckIntervalMs ?? 5 * 60 * 1000;
    this.timer = setInterval(() => {
      void this.checkAll();
    }, interval);
  }

  stopPeriodicCheck(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async destroy(): Promise<void> {
    this.stopPeriodicCheck();
    await Promise.all(this.pool.map((p) => p.dispatcher.close()));
    this.pool = [];
  }
}
