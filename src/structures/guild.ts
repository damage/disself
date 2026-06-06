import type { RawGuild } from "../types/api.js";
import { snowflakeToDate } from "../utils/snowflake.js";

export class Guild {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
  readonly ownerId: string;
  readonly memberCount: number | undefined;

  constructor(raw: RawGuild) {
    this.id = raw.id;
    this.name = raw.name;
    this.icon = raw.icon;
    this.ownerId = raw.owner_id;
    this.memberCount = raw.member_count;
  }

  get createdAt(): Date {
    return snowflakeToDate(this.id);
  }
}
