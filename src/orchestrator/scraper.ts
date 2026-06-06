import { writeFile } from "node:fs/promises";
import type { RestClient } from "../rest/client.js";
import { channelHistory } from "../rest/helpers/history.js";
import type { RawMessage } from "../types/api.js";

export interface ScrapeOptions {
  channelId: string;
  
  limit?: number;
  
  before?: string;
  
  after?: string;
  
  delayMs?: number;
  
  onProgress?: (count: number) => void;
}

export async function scrapeChannel(
  rest: RestClient,
  opts: ScrapeOptions,
): Promise<RawMessage[]> {
  const out: RawMessage[] = [];
  for await (const msg of channelHistory(rest, opts.channelId, {
    cap: opts.limit,
    before: opts.before,
    after: opts.after,
  })) {
    out.push(msg);
    if (opts.onProgress && out.length % 100 === 0) opts.onProgress(out.length);
    if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
  }
  return out;
}

export async function dumpChannel(
  rest: RestClient,
  filePath: string,
  opts: ScrapeOptions,
): Promise<number> {
  const messages = await scrapeChannel(rest, opts);
  await writeFile(filePath, JSON.stringify(messages, null, 2), "utf8");
  return messages.length;
}
