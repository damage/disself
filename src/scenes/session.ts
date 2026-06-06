import type { MessageContext } from "../contexts/message.js";

export interface SessionState {
  
  scene?: string;
  
  data: Record<string, unknown>;
}

export interface SessionStorage {
  get(key: string): Promise<SessionState | undefined>;
  set(key: string, value: SessionState): Promise<void>;
  delete(key: string): Promise<void>;
}

export class MemorySessionStorage implements SessionStorage {
  private map = new Map<string, SessionState>();

  async get(key: string): Promise<SessionState | undefined> {
    return this.map.get(key);
  }
  async set(key: string, value: SessionState): Promise<void> {
    this.map.set(key, value);
  }
  async delete(key: string): Promise<void> {
    this.map.delete(key);
  }
}

export interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ...args: unknown[]): Promise<unknown>;
  del(key: string): Promise<number>;
}

export class RedisSessionStorage implements SessionStorage {
  constructor(
    private readonly redis: RedisLike,
    private readonly opts: { prefix?: string; ttlSeconds?: number } = {},
  ) {}

  private k(key: string): string {
    return `${this.opts.prefix ?? "disself:session:"}${key}`;
  }

  async get(key: string): Promise<SessionState | undefined> {
    const raw = await this.redis.get(this.k(key));
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as SessionState;
    } catch {
      return undefined;
    }
  }

  async set(key: string, value: SessionState): Promise<void> {
    const ttl = this.opts.ttlSeconds;
    const json = JSON.stringify(value);
    if (ttl) {
      await this.redis.set(this.k(key), json, "EX", ttl);
    } else {
      await this.redis.set(this.k(key), json);
    }
  }

  async delete(key: string): Promise<void> {
    await this.redis.del(this.k(key));
  }
}

export type SessionKeyFn = (ctx: MessageContext) => string;

export const defaultSessionKey: SessionKeyFn = (ctx) =>
  `${ctx.message.guildId ?? "dm"}:${ctx.message.channelId}:${ctx.message.author.id}`;
