import type { RawUser } from "../types/api.js";
import { snowflakeToDate } from "../utils/snowflake.js";

export class User {
  readonly id: string;
  readonly username: string;
  readonly discriminator: string;
  readonly globalName: string | null;
  readonly avatar: string | null;
  readonly bot: boolean;
  private readonly raw: RawUser;

  constructor(raw: RawUser) {
    this.raw = raw;
    this.id = raw.id;
    this.username = raw.username;
    this.discriminator = raw.discriminator;
    this.globalName = raw.global_name;
    this.avatar = raw.avatar;
    this.bot = raw.bot ?? false;
  }

  get tag(): string {
    if (this.discriminator && this.discriminator !== "0") {
      return `${this.username}#${this.discriminator}`;
    }
    return this.globalName ?? this.username;
  }

  get createdAt(): Date {
    return snowflakeToDate(this.id);
  }

  toJSON(): RawUser {
    return this.raw;
  }
}
