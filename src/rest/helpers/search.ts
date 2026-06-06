import type { RestClient } from "../client.js";
import type { RawMessage } from "../../types/api.js";

export interface SearchOptions {
  guildId?: string;
  channelId?: string;
  authorId?: string;
  content?: string;
  has?: ("link" | "embed" | "file" | "video" | "image" | "sound")[];
  mentions?: string;
  before?: string;
  after?: string;
  offset?: number;
}

export interface SearchResult {
  total_results: number;
  messages: RawMessage[][];
}

export async function searchMessages(
  rest: RestClient,
  opts: SearchOptions,
): Promise<SearchResult> {
  const query: Record<string, string | number> = {};
  if (opts.authorId) query.author_id = opts.authorId;
  if (opts.content) query.content = opts.content;
  if (opts.mentions) query.mentions = opts.mentions;
  if (opts.before) query.max_id = opts.before;
  if (opts.after) query.min_id = opts.after;
  if (opts.offset) query.offset = opts.offset;
  if (opts.has?.length) {
    for (const h of opts.has) query.has = h; 
  }
  if (opts.channelId) query.channel_id = opts.channelId;

  const path = opts.guildId
    ? `/guilds/${opts.guildId}/messages/search`
    : `/channels/${opts.channelId}/messages/search`;
  return rest.get<SearchResult>(path, { query });
}
