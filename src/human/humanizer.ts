import type { MessageContext } from "../contexts/message.js";
import type { Message } from "../structures/message.js";
import { sleep } from "../utils/snowflake.js";

export interface HumanizerOptions {
  
  cpm?: number;
  
  jitterMs?: [number, number];
  
  typing?: boolean;
  
  initialDelayMs?: [number, number];
}

export class Humanizer {
  constructor(private readonly opts: HumanizerOptions = {}) {}

  private rand(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  typingDuration(text: string): number {
    const cpm = this.opts.cpm ?? 380;
    const baseMs = (text.length / cpm) * 60_000;
    const [jMin, jMax] = this.opts.jitterMs ?? [200, 1500];
    return Math.round(baseMs + this.rand(jMin, jMax));
  }

  async beforeSend(ctx: MessageContext, text: string): Promise<void> {
    if (this.opts.initialDelayMs) {
      const [a, b] = this.opts.initialDelayMs;
      await sleep(this.rand(a, b));
    }
    if (this.opts.typing !== false) {
      await ctx.startTyping().catch(() => undefined);
    }
    await sleep(this.typingDuration(text));
  }

  async send(ctx: MessageContext, text: string): Promise<Message> {
    await this.beforeSend(ctx, text);
    return ctx.send(text);
  }

  async reply(ctx: MessageContext, text: string): Promise<Message> {
    await this.beforeSend(ctx, text);
    return ctx.reply(text);
  }
}
