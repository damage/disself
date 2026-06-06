

export interface RawUser {
  id: string;
  username: string;
  discriminator: string;
  global_name: string | null;
  avatar: string | null;
  bot?: boolean;
  system?: boolean;
  email?: string | null;
  phone?: string | null;
  verified?: boolean;
  flags?: number;
  premium_type?: number;
}

export interface RawMember {
  user?: RawUser;
  nick?: string | null;
  roles: string[];
  joined_at: string;
  premium_since?: string | null;
  pending?: boolean;
}

export interface RawMessage {
  id: string;
  channel_id: string;
  guild_id?: string;
  author: RawUser;
  member?: RawMember;
  content: string;
  timestamp: string;
  edited_timestamp: string | null;
  tts: boolean;
  mention_everyone: boolean;
  mentions: RawUser[];
  mention_roles: string[];
  attachments: RawAttachment[];
  embeds: unknown[];
  pinned: boolean;
  type: number;
  application_id?: string;
  webhook_id?: string;
  flags?: number;
  components?: unknown[];
  referenced_message?: RawMessage | null;
}

export interface RawAttachment {
  id: string;
  filename: string;
  size: number;
  url: string;
  proxy_url: string;
  height?: number | null;
  width?: number | null;
  content_type?: string;
}

export interface RawChannel {
  id: string;
  type: number;
  guild_id?: string;
  name?: string;
  topic?: string | null;
  nsfw?: boolean;
  parent_id?: string | null;
  recipients?: RawUser[];
}

export interface RawGuild {
  id: string;
  name: string;
  icon: string | null;
  owner_id: string;
  member_count?: number;
}

export interface RawReady {
  v: number;
  user: RawUser;
  session_id: string;
  resume_gateway_url: string;
  guilds: RawGuild[];
  private_channels?: RawChannel[];
  relationships?: unknown[];
  user_settings?: unknown;
}

export interface SendMessagePayload {
  content?: string;
  tts?: boolean;
  nonce?: string;
  message_reference?: {
    message_id: string;
    channel_id?: string;
    guild_id?: string;
    fail_if_not_exists?: boolean;
  };
  allowed_mentions?: {
    parse?: ("users" | "roles" | "everyone")[];
    users?: string[];
    roles?: string[];
    replied_user?: boolean;
  };
}
