import { request, type Dispatcher } from "undici";

interface CacheEntry {
  buildNumber: number;
  fetchedAt: number;
}

export interface BuildFetcherOptions {
  dispatcher?: Dispatcher;
  userAgent?: string;
  
  ttlMs?: number;
}

const DEFAULT_TTL = 6 * 60 * 60 * 1000;

export class BuildNumberFetcher {
  private cache: CacheEntry | null = null;
  private inflight: Promise<number> | null = null;

  constructor(private readonly opts: BuildFetcherOptions = {}) {}

  async get(): Promise<number> {
    const ttl = this.opts.ttlMs ?? DEFAULT_TTL;
    if (this.cache && Date.now() - this.cache.fetchedAt < ttl) {
      return this.cache.buildNumber;
    }
    if (this.inflight) return this.inflight;
    this.inflight = this.fetch().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  async refresh(): Promise<number> {
    this.cache = null;
    return this.get();
  }

  private async fetch(): Promise<number> {
    const headers = {
      "User-Agent":
        this.opts.userAgent ??
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
          "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9",
    };

    const appRes = await request("https://discord.com/app", {
      method: "GET",
      headers,
      dispatcher: this.opts.dispatcher,
    });
    const html = await appRes.body.text();

    
    const matches = Array.from(
      html.matchAll(/\/assets\/([a-f0-9]{16,}\.js)/gi),
    ).map((m) => m[1] as string);
    const unique = Array.from(new Set(matches));
    
    const candidates = unique.slice(-5).reverse();

    for (const file of candidates) {
      try {
        const res = await request(`https://discord.com/assets/${file}`, {
          method: "GET",
          headers,
          dispatcher: this.opts.dispatcher,
        });
        const js = await res.body.text();
        const m =
          js.match(/build_number\s*[:=]\s*["']?(\d{4,})/) ??
          js.match(/buildNumber\s*[:=]\s*["']?(\d{4,})/);
        if (m && m[1]) {
          const buildNumber = Number(m[1]);
          this.cache = { buildNumber, fetchedAt: Date.now() };
          return buildNumber;
        }
      } catch {
        
      }
    }

    if (this.cache) return this.cache.buildNumber;
    throw new Error("Failed to extract Discord client_build_number");
  }
}
