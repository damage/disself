import type { RestClient } from "../client.js";
import type { RawUser } from "../../types/api.js";

const enc = (e: string): string => encodeURIComponent(e);

export function addReaction(
  rest: RestClient,
  channelId: string,
  messageId: string,
  emoji: string,
): Promise<void> {
  return rest.put<void>(
    `/channels/${channelId}/messages/${messageId}/reactions/${enc(emoji)}/@me`,
  );
}

export function removeReaction(
  rest: RestClient,
  channelId: string,
  messageId: string,
  emoji: string,
): Promise<void> {
  return rest.delete<void>(
    `/channels/${channelId}/messages/${messageId}/reactions/${enc(emoji)}/@me`,
  );
}

export interface ReactionUserQuery {
  limit?: number;
  after?: string;
  type?: 0 | 1; 
}

export function listReactionUsers(
  rest: RestClient,
  channelId: string,
  messageId: string,
  emoji: string,
  query: ReactionUserQuery = {},
): Promise<RawUser[]> {
  return rest.get<RawUser[]>(
    `/channels/${channelId}/messages/${messageId}/reactions/${enc(emoji)}`,
    { query: query as Record<string, string | number | boolean> },
  );
}
