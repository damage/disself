import type { RawMessage } from "../types/api.js";
import { snowflakeToDate } from "../utils/snowflake.js";
import { User } from "./user.js";

export class Message {
  readonly id: string;
  readonly channelId: string;
  readonly guildId: string | undefined;
  readonly content: string;
  readonly author: User;
  readonly mentionEveryone: boolean;
  readonly mentions: User[];
  readonly pinned: boolean;
  readonly type: number;
  readonly referencedMessage: Message | null;
  private readonly raw: RawMessage;

  constructor(raw: RawMessage) {
    this.raw = raw;
    this.id = raw.id;
    this.channelId = raw.channel_id;
    this.guildId = raw.guild_id;
    this.content = raw.content;
    this.author = new User(raw.author);
    this.mentionEveryone = raw.mention_everyone;
    this.mentions = raw.mentions.map((u) => new User(u));
    this.pinned = raw.pinned;
    this.type = raw.type;
    this.referencedMessage = raw.referenced_message
      ? new Message(raw.referenced_message)
      : null;
  }

  get createdAt(): Date {
    return snowflakeToDate(this.id);
  }

  get isDM(): boolean {
    return this.guildId === undefined;
  }

  toJSON(): RawMessage {
    return this.raw;
  }
}
