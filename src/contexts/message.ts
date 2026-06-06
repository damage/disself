import type { Client } from "../client.js";
import { Message } from "../structures/message.js";
import type { RawMessage, SendMessagePayload } from "../types/api.js";
import { Routes } from "../rest/routes.js";
import { generateNonce } from "../utils/snowflake.js";
import { BaseContext } from "./base.js";

export interface ReplyOptions {
  mention?: boolean;
  tts?: boolean;
}

export class MessageContext extends BaseContext {
  readonly message: Message;

  constructor(client: Client, raw: RawMessage) {
    super(client);
    this.message = new Message(raw);
  }

  get text(): string {
    return this.message.content;
  }

  get authorId(): string {
    return this.message.author.id;
  }

  get isFromMe(): boolean {
    return this.message.author.id === this.client.user?.id;
  }

  async send(content: string | SendMessagePayload): Promise<Message> {
    const body: SendMessagePayload =
      typeof content === "string"
        ? { content, nonce: generateNonce() }
        : { nonce: generateNonce(), ...content };
    const raw = await this.client.rest.post<RawMessage>(
      Routes.channelMessages(this.message.channelId),
      { body },
    );
    return new Message(raw);
  }

  async reply(
    content: string | SendMessagePayload,
    opts: ReplyOptions = {},
  ): Promise<Message> {
    const base: SendMessagePayload =
      typeof content === "string" ? { content } : { ...content };
    base.nonce ??= generateNonce();
    base.tts = opts.tts ?? base.tts;
    base.message_reference = {
      message_id: this.message.id,
      channel_id: this.message.channelId,
      ...(this.message.guildId ? { guild_id: this.message.guildId } : {}),
      fail_if_not_exists: false,
    };
    base.allowed_mentions = {
      ...(base.allowed_mentions ?? {}),
      replied_user: opts.mention ?? false,
    };
    const raw = await this.client.rest.post<RawMessage>(
      Routes.channelMessages(this.message.channelId),
      { body: base },
    );
    return new Message(raw);
  }

  async delete(): Promise<void> {
    await this.client.rest.delete(
      Routes.channelMessage(this.message.channelId, this.message.id),
    );
  }

  async startTyping(): Promise<void> {
    await this.client.rest.post(Routes.channelTyping(this.message.channelId));
  }
}
