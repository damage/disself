import type { MessageContext } from "../contexts/message.js";
import type { RawEmbed } from "./embed.js";
import { sleep } from "../utils/snowflake.js";

export interface PaginationPage {
  content?: string;
  embeds?: RawEmbed[];
}

export interface PaginatorOptions {
  pages: PaginationPage[];
  
  intervalMs?: number;
  auto?: boolean;
}

export class Paginator {
  private index = 0;
  constructor(private readonly opts: PaginatorOptions) {
    if (opts.pages.length === 0) throw new Error("pages cannot be empty");
  }

  current(): PaginationPage {
    return this.opts.pages[this.index]!;
  }

  next(): PaginationPage {
    this.index = (this.index + 1) % this.opts.pages.length;
    return this.current();
  }

  prev(): PaginationPage {
    this.index = (this.index - 1 + this.opts.pages.length) % this.opts.pages.length;
    return this.current();
  }

  async start(ctx: MessageContext): Promise<() => void> {
    const sent = await ctx.send(this.current());
    let stopped = false;
    const stop = (): void => {
      stopped = true;
    };
    if (this.opts.auto) {
      const interval = this.opts.intervalMs ?? 5000;
      void (async () => {
        while (!stopped) {
          await sleep(interval);
          if (stopped) break;
          this.next();
          await ctx.client.rest
            .patch(`/channels/${sent.channelId}/messages/${sent.id}`, {
              body: this.current(),
            })
            .catch(() => undefined);
        }
      })();
    }
    return stop;
  }
}
