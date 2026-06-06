import type { Middleware } from "../composer/composer.js";
import type { MessageContext } from "../contexts/message.js";

export interface Stats {
  startedAt: number;
  messagesSeen: number;
  messagesByGuild: Record<string, number>;
  messagesByUser: Record<string, number>;
  errors: number;
}

export class StatTracker {
  private data: Stats = {
    startedAt: Date.now(),
    messagesSeen: 0,
    messagesByGuild: {},
    messagesByUser: {},
    errors: 0,
  };

  middleware(): Middleware<MessageContext> {
    return async (ctx, next) => {
      this.data.messagesSeen++;
      const g = ctx.message.guildId ?? "dm";
      this.data.messagesByGuild[g] = (this.data.messagesByGuild[g] ?? 0) + 1;
      const u = ctx.message.author.id;
      this.data.messagesByUser[u] = (this.data.messagesByUser[u] ?? 0) + 1;
      try {
        await next();
      } catch (err) {
        this.data.errors++;
        throw err;
      }
    };
  }

  snapshot(): Stats {
    return JSON.parse(JSON.stringify(this.data)) as Stats;
  }

  reset(): void {
    this.data = {
      startedAt: Date.now(),
      messagesSeen: 0,
      messagesByGuild: {},
      messagesByUser: {},
      errors: 0,
    };
  }
}
