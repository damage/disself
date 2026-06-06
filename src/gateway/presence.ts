import type { Shard } from "./shard.js";
import { GatewayOpcode } from "../types/constants.js";

export interface PresencePayload {
  status?: "online" | "idle" | "dnd" | "invisible";
  since?: number;
  afk?: boolean;
  activities?: PresenceActivity[];
}

export interface PresenceActivity {
  name: string;
  
  type: 0 | 1 | 2 | 3 | 4 | 5;
  url?: string;
  state?: string;
  details?: string;
  emoji?: { name: string; id?: string; animated?: boolean };
  application_id?: string;
}

export function updatePresence(shard: Shard, presence: PresencePayload): void {
  shard.send({
    op: GatewayOpcode.PresenceUpdate,
    d: {
      since: presence.since ?? null,
      activities: presence.activities ?? [],
      status: presence.status ?? "online",
      afk: presence.afk ?? false,
    },
  });
}

export function updateVoiceState(
  shard: Shard,
  guildId: string,
  channelId: string | null,
  opts: { selfMute?: boolean; selfDeaf?: boolean } = {},
): void {
  shard.send({
    op: GatewayOpcode.VoiceStateUpdate,
    d: {
      guild_id: guildId,
      channel_id: channelId,
      self_mute: opts.selfMute ?? false,
      self_deaf: opts.selfDeaf ?? false,
    },
  });
}
