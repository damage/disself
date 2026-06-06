import type { Client } from "../client.js";
import type { Message } from "../structures/message.js";
import { Humanizer } from "../human/humanizer.js";
import { ensureDm } from "../rest/helpers/friends.js";
import { Routes } from "../rest/routes.js";
import { sleep } from "../utils/snowflake.js";

export interface MassDmOptions {
  recipients: string[];
  
  content: string | ((userId: string) => string | Promise<string>);
  
  delayMs?: [number, number];
  
  maxConsecutiveFailures?: number;
  
  humanize?: boolean;
  
  onResult?: (
    userId: string,
    result: { ok: true; message: Message } | { ok: false; error: unknown },
  ) => void;
}

export interface MassDmReport {
  sent: number;
  failed: number;
  cancelled: boolean;
}

export class MassDm {
  private cancelled = false;

  constructor(private readonly client: Client) {}

  cancel(): void {
    this.cancelled = true;
  }

  async run(opts: MassDmOptions): Promise<MassDmReport> {
    const [dMin, dMax] = opts.delayMs ?? [4000, 12000];
    const human = opts.humanize ? new Humanizer() : null;
    const limit = opts.maxConsecutiveFailures ?? 5;
    let sent = 0;
    let failed = 0;
    let inARow = 0;

    for (const userId of opts.recipients) {
      if (this.cancelled) break;
      try {
        const channel = await ensureDm(this.client.rest, userId);
        const text =
          typeof opts.content === "string"
            ? opts.content
            : await opts.content(userId);

        if (human) {
          await this.client.rest.post(Routes.channelTyping(channel.id));
          await sleep(human.typingDuration(text));
        }
        const message = await this.client.rest.post<{
          id: string;
          channel_id: string;
        } & Record<string, unknown>>(
          Routes.channelMessages(channel.id),
          { body: { content: text } },
        );
        sent++;
        inARow = 0;
        opts.onResult?.(userId, {
          ok: true,
          message: message as unknown as Message,
        });
      } catch (err) {
        failed++;
        inARow++;
        opts.onResult?.(userId, { ok: false, error: err });
        if (inARow >= limit) {
          this.cancelled = true;
          break;
        }
      }

      const wait = dMin + Math.random() * (dMax - dMin);
      await sleep(wait);
    }

    return { sent, failed, cancelled: this.cancelled };
  }
}
