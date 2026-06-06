import type { RestClient } from "../client.js";
import type { RawMessage } from "../../types/api.js";

export async function* channelHistory(
  rest: RestClient,
  channelId: string,
  opts: { limit?: number; before?: string; after?: string; cap?: number } = {},
): AsyncGenerator<RawMessage> {
  const limit = Math.min(opts.limit ?? 100, 100);
  let before = opts.before;
  let yielded = 0;
  while (true) {
    const query: Record<string, string | number> = { limit };
    if (before) query.before = before;
    if (opts.after) query.after = opts.after;
    const batch = await rest.get<RawMessage[]>(
      `/channels/${channelId}/messages`,
      { query },
    );
    if (batch.length === 0) return;
    for (const m of batch) {
      yield m;
      yielded++;
      if (opts.cap && yielded >= opts.cap) return;
    }
    before = batch[batch.length - 1]!.id;
    if (batch.length < limit) return;
  }
}
