import type { Client } from "../client.js";
import { Guild } from "../structures/guild.js";
import type { RawGuild } from "../types/api.js";
import {
  buildLazyRequest,
  buildMemberRanges,
} from "../gateway/lazy-guild.js";
import { sleep } from "../utils/snowflake.js";
import { BaseContext } from "./base.js";

export class GuildContext extends BaseContext {
  readonly guild: Guild;

  constructor(client: Client, raw: RawGuild) {
    super(client);
    this.guild = new Guild(raw);
  }

  async syncMembers(channelId: string, delayMs = 750): Promise<void> {
    const total = this.guild.memberCount ?? 0;
    if (total === 0) return;
    const chunks = buildMemberRanges(total);
    for (const ranges of chunks) {
      this.client.shard.send(
        buildLazyRequest({
          guildId: this.guild.id,
          channels: { [channelId]: ranges },
        }),
      );
      await sleep(delayMs);
    }
  }
}
