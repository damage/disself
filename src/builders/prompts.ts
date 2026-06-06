import type { MessageContext } from "../contexts/message.js";
import { sleep } from "../utils/snowflake.js";

export async function ask(
  ctx: MessageContext,
  prompt: string,
  opts: { timeoutMs?: number; filter?: (next: MessageContext) => boolean } = {},
): Promise<string | null> {
  await ctx.send(prompt);
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const want = opts.filter ?? ((m) => m.authorId === ctx.authorId && m.message.channelId === ctx.message.channelId);

  return new Promise<string | null>((resolve) => {
    const onMessage = (m: MessageContext): void => {
      if (!want(m)) return;
      cleanup();
      resolve(m.text);
    };
    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, timeoutMs);
    const cleanup = (): void => {
      clearTimeout(timer);
      ctx.client.off("message", onMessage);
    };
    ctx.client.on("message", onMessage);
  });
}

export async function confirm(
  ctx: MessageContext,
  prompt: string,
  opts: { timeoutMs?: number } = {},
): Promise<boolean> {
  const answer = await ask(ctx, prompt, opts);
  if (!answer) return false;
  return /^(y|yes|да|\+|true|1)$/i.test(answer.trim());
}

export const debounceWait = sleep;
