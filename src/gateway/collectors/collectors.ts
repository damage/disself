import type { Client } from "../../client.js";
import type { MessageContext } from "../../contexts/message.js";

export interface CollectorOptions<T> {
  filter?: (item: T) => boolean;
  
  max?: number;
  
  idleMs?: number;
  
  timeoutMs?: number;
}

export interface CollectorResult<T> {
  items: T[];
  reason: "max" | "idle" | "timeout" | "manual";
}

abstract class BaseCollector<T> {
  protected items: T[] = [];
  protected resolve!: (r: CollectorResult<T>) => void;
  protected idleTimer: NodeJS.Timeout | null = null;
  protected totalTimer: NodeJS.Timeout | null = null;
  protected ended = false;

  constructor(protected readonly opts: CollectorOptions<T>) {}

  protected armIdle(): void {
    if (!this.opts.idleMs) return;
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.stop("idle"), this.opts.idleMs);
  }

  protected accept(item: T): void {
    if (this.ended) return;
    if (this.opts.filter && !this.opts.filter(item)) return;
    this.items.push(item);
    this.armIdle();
    if (this.opts.max && this.items.length >= this.opts.max) {
      this.stop("max");
    }
  }

  stop(reason: CollectorResult<T>["reason"] = "manual"): void {
    if (this.ended) return;
    this.ended = true;
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.totalTimer) clearTimeout(this.totalTimer);
    this.cleanup();
    this.resolve({ items: this.items, reason });
  }

  protected abstract cleanup(): void;

  start(): Promise<CollectorResult<T>> {
    if (this.opts.timeoutMs) {
      this.totalTimer = setTimeout(
        () => this.stop("timeout"),
        this.opts.timeoutMs,
      );
    }
    this.armIdle();
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }
}

export class MessageCollector extends BaseCollector<MessageContext> {
  private listener?: (ctx: MessageContext) => void;
  constructor(
    private readonly client: Client,
    opts: CollectorOptions<MessageContext>,
  ) {
    super(opts);
  }
  start(): Promise<CollectorResult<MessageContext>> {
    this.listener = (ctx): void => this.accept(ctx);
    this.client.on("message", this.listener);
    return super.start();
  }
  protected cleanup(): void {
    if (this.listener) this.client.off("message", this.listener);
  }
}

export interface ReactionEvent {
  user_id: string;
  channel_id: string;
  message_id: string;
  guild_id?: string;
  emoji: { name: string | null; id: string | null; animated?: boolean };
}

export class ReactionCollector extends BaseCollector<ReactionEvent> {
  private listener?: (payload: { event: string; data: unknown }) => void;
  constructor(
    private readonly client: Client,
    opts: CollectorOptions<ReactionEvent>,
  ) {
    super(opts);
  }
  start(): Promise<CollectorResult<ReactionEvent>> {
    this.listener = ({ event, data }): void => {
      if (event === "MESSAGE_REACTION_ADD") {
        this.accept(data as ReactionEvent);
      }
    };
    this.client.on("raw", this.listener);
    return super.start();
  }
  protected cleanup(): void {
    if (this.listener) this.client.off("raw", this.listener);
  }
}
