

export const API_VERSION = 9;
export const API_BASE = `https://discord.com/api/v${API_VERSION}`;
export const CDN_BASE = "https://cdn.discordapp.com";

export const GATEWAY_VERSION = 9;
export const GATEWAY_ENCODING = "json" as const;

export enum GatewayOpcode {
  Dispatch = 0,
  Heartbeat = 1,
  Identify = 2,
  PresenceUpdate = 3,
  VoiceStateUpdate = 4,
  Resume = 6,
  Reconnect = 7,
  RequestGuildMembers = 8,
  InvalidSession = 9,
  Hello = 10,
  HeartbeatAck = 11,
  GuildSubscriptions = 14,
}

export enum GatewayCloseCode {
  UnknownError = 4000,
  UnknownOpcode = 4001,
  DecodeError = 4002,
  NotAuthenticated = 4003,
  AuthenticationFailed = 4004,
  AlreadyAuthenticated = 4005,
  InvalidSequence = 4007,
  RateLimited = 4008,
  SessionTimedOut = 4009,
  InvalidShard = 4010,
  ShardingRequired = 4011,
  InvalidApiVersion = 4012,
  InvalidIntents = 4013,
  DisallowedIntents = 4014,
}

export const GatewayEvents = {
  Ready: "READY",
  ReadySupplemental: "READY_SUPPLEMENTAL",
  Resumed: "RESUMED",
  MessageCreate: "MESSAGE_CREATE",
  MessageUpdate: "MESSAGE_UPDATE",
  MessageDelete: "MESSAGE_DELETE",
  TypingStart: "TYPING_START",
  GuildCreate: "GUILD_CREATE",
  GuildDelete: "GUILD_DELETE",
  ChannelCreate: "CHANNEL_CREATE",
  PresenceUpdate: "PRESENCE_UPDATE",
  RelationshipAdd: "RELATIONSHIP_ADD",
  RelationshipRemove: "RELATIONSHIP_REMOVE",
} as const;

export type GatewayEventName =
  (typeof GatewayEvents)[keyof typeof GatewayEvents];
