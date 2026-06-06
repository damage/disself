import { GatewayOpcode } from "../types/constants.js";

export interface LazyRequestRange {
  
  range: [start: number, end: number];
}

export interface LazyRequestOptions {
  guildId: string;
  
  channels: Record<string, [number, number][]>;
  typing?: boolean;
  threads?: boolean;
  activities?: boolean;
}

export function buildLazyRequest(opts: LazyRequestOptions): {
  op: GatewayOpcode.GuildSubscriptions;
  d: Record<string, unknown>;
} {
  return {
    op: GatewayOpcode.GuildSubscriptions,
    d: {
      guild_id: opts.guildId,
      typing: opts.typing ?? true,
      threads: opts.threads ?? true,
      activities: opts.activities ?? true,
      channels: opts.channels,
    },
  };
}

export function buildMemberRanges(memberCount: number): [number, number][][] {
  const ranges: [number, number][] = [];
  for (let i = 0; i < memberCount; i += 100) {
    ranges.push([i, Math.min(i + 99, memberCount - 1)]);
  }
  const chunks: [number, number][][] = [];
  for (let i = 0; i < ranges.length; i += 3) {
    chunks.push(ranges.slice(i, i + 3));
  }
  return chunks;
}
