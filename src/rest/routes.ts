

const MAJOR = new Set(["channels", "guilds", "webhooks"]);

export function getBucketRoute(method: string, path: string): string {
  
  const parts = path.split("/").filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const cur = parts[i]!;
    const prev = parts[i - 1];
    if (/^\d{16,20}$/.test(cur) && !(prev && MAJOR.has(prev))) {
      out.push(":id");
    } else {
      out.push(cur);
    }
  }
  
  const route = out.join("/");
  if (method === "DELETE" && /channels\/\d+\/messages\/:id/.test(route)) {
    return `DELETE ${route}`;
  }
  return route;
}

export const Routes = {
  channelMessages: (channelId: string) => `/channels/${channelId}/messages`,
  channelMessage: (channelId: string, messageId: string) =>
    `/channels/${channelId}/messages/${messageId}`,
  channelTyping: (channelId: string) => `/channels/${channelId}/typing`,
  userMe: () => "/users/@me",
  userMeGuilds: () => "/users/@me/guilds",
  userChannels: () => "/users/@me/channels",
  guild: (guildId: string) => `/guilds/${guildId}`,
  gatewayBot: () => "/gateway/bot",
  gateway: () => "/gateway",
} as const;
