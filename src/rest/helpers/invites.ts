import type { RestClient } from "../client.js";

export interface InviteInfo {
  code: string;
  guild?: { id: string; name: string };
  channel?: { id: string; name: string };
}

export function getInvite(
  rest: RestClient,
  code: string,
  withCounts = true,
): Promise<InviteInfo> {
  return rest.get<InviteInfo>(`/invites/${encodeURIComponent(code)}`, {
    query: { with_counts: withCounts ? 1 : 0 },
  });
}

export function acceptInvite(
  rest: RestClient,
  code: string,
): Promise<unknown> {
  return rest.post(`/invites/${encodeURIComponent(code)}`, {
    body: {},
  });
}

export function leaveGuild(
  rest: RestClient,
  guildId: string,
  lurking = false,
): Promise<void> {
  return rest.delete<void>(`/users/@me/guilds/${guildId}`, {
    body: { lurking },
  });
}
