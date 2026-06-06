
export { Client, type ClientOptions } from "./client.js";
export { RestClient, type RestOptions } from "./rest/client.js";
export { Shard } from "./gateway/shard.js";
export { Routes } from "./rest/routes.js";
export { HTTPError, CaptchaRequiredError } from "./rest/errors.js";

export { Composer } from "./composer/composer.js";
export { HearComposer, type HearCondition } from "./composer/hear.js";
export type { Middleware, NextFn } from "./composer/composer.js";

export { BaseContext } from "./contexts/base.js";
export { MessageContext } from "./contexts/message.js";
export { GuildContext } from "./contexts/guild.js";

export { User } from "./structures/user.js";
export { Message } from "./structures/message.js";
export { Guild } from "./structures/guild.js";

export {
  buildLazyRequest,
  buildMemberRanges,
} from "./gateway/lazy-guild.js";
export {
  updatePresence,
  updateVoiceState,
  type PresencePayload,
  type PresenceActivity,
} from "./gateway/presence.js";
export { MemberListAggregator } from "./gateway/member-list-aggregator.js";
export {
  MessageCollector,
  ReactionCollector,
  type CollectorOptions,
  type CollectorResult,
  type ReactionEvent,
} from "./gateway/collectors/collectors.js";

export { EmbedBuilder, type RawEmbed } from "./builders/embed.js";
export {
  fileFromPath,
  buildMultipart,
  type FileAttachment,
} from "./builders/file.js";
export { CooldownManager } from "./builders/cooldown.js";
export { Logger, type LoggerOptions, type LogLevel } from "./builders/logger.js";
export { Scheduler, type Job } from "./builders/scheduler.js";
export { ask, confirm, debounceWait } from "./builders/prompts.js";
export { Markdown } from "./builders/markdown.js";
export {
  PermissionsBitField,
  Permissions,
  type PermissionName,
} from "./builders/permissions.js";
export {
  Paginator,
  type PaginationPage,
  type PaginatorOptions,
} from "./builders/pagination.js";

export { channelHistory } from "./rest/helpers/history.js";
export {
  searchMessages,
  type SearchOptions,
  type SearchResult,
} from "./rest/helpers/search.js";
export {
  addReaction,
  removeReaction,
  listReactionUsers,
  type ReactionUserQuery,
} from "./rest/helpers/reactions.js";
export {
  listRelationships,
  addFriend,
  blockUser,
  removeRelationship,
  ensureDm,
  type RawRelationship,
  type RelationshipType,
} from "./rest/helpers/friends.js";
export { getNote, setNote } from "./rest/helpers/notes.js";
export {
  patchProfile,
  setCustomStatus,
  type ProfilePatch,
  type CustomStatus,
} from "./rest/helpers/profile.js";
export {
  getInvite,
  acceptInvite,
  leaveGuild,
  type InviteInfo,
} from "./rest/helpers/invites.js";

export type {
  CaptchaSolver,
  CaptchaTask,
  CaptchaSolution,
} from "./captcha/solver.js";
export {
  TwoCaptchaSolver,
  type TwoCaptchaOptions,
} from "./captcha/two-captcha.js";
export {
  CapMonsterSolver,
  type CapMonsterOptions,
} from "./captcha/cap-monster.js";

export {
  ProxyPool,
  type ProxyEntry,
  type ProxyPoolOptions,
  type PooledProxy,
} from "./proxy/pool.js";

export {
  Hub,
  type HubOptions,
  type AccountSpec,
  type ManagedClient,
} from "./orchestrator/hub.js";
export { MassDm, type MassDmOptions, type MassDmReport } from "./orchestrator/mass-dm.js";
export {
  scrapeChannel,
  dumpChannel,
  type ScrapeOptions,
} from "./orchestrator/scraper.js";
export { PluginRegistry, type Plugin } from "./orchestrator/plugins.js";
export { StatTracker, type Stats } from "./orchestrator/stats.js";

export {
  clickButton,
  submitSelectMenu,
  submitModal,
  invokeSlashCommand,
  sendInteraction,
  InteractionType,
  ComponentType,
  type ModalField,
  type SlashCommandSpec,
  type RawComponent,
  type InteractionRequest,
} from "./interactions/interactions.js";

export {
  Scenes,
  type Scene,
  type SceneApi,
  type SceneMessageContext,
  type SceneStepHandler,
  type ScenesOptions,
} from "./scenes/scenes.js";
export {
  MemorySessionStorage,
  RedisSessionStorage,
  defaultSessionKey,
  type SessionStorage,
  type SessionState,
  type SessionKeyFn,
  type RedisLike,
} from "./scenes/session.js";

export { Humanizer, type HumanizerOptions } from "./human/humanizer.js";

export {
  USER_AGENTS,
  randomUserAgent,
  superPropertiesFromUA,
} from "./anti-detect/user-agents.js";
export { validateToken, type TokenInfo } from "./anti-detect/token-validator.js";
export { fetchDcfCookies } from "./anti-detect/cookies.js";
export { TLS_FINGERPRINT_NOTE } from "./anti-detect/tls.js";

export { attachEventLogger } from "./dx/event-logger.js";
export { loadConfig, type DiskConfig } from "./dx/config.js";
export { command, hear, attachClass } from "./dx/decorators.js";
export { HOT_RELOAD_NOTE } from "./dx/hot-reload.js";

export {
  DEFAULT_SUPER_PROPERTIES,
  DEFAULT_USER_AGENT,
  encodeSuperProperties,
  type SuperProperties,
} from "./utils/super-properties.js";
export {
  BuildNumberFetcher,
  type BuildFetcherOptions,
} from "./utils/build-number.js";
export {
  snowflake,
  snowflakeToDate,
  generateNonce,
  sleep,
} from "./utils/snowflake.js";
export {
  API_BASE,
  API_VERSION,
  CDN_BASE,
  GATEWAY_VERSION,
  GatewayOpcode,
  GatewayCloseCode,
  GatewayEvents,
  type GatewayEventName,
} from "./types/constants.js";
export type {
  RawUser,
  RawMember,
  RawMessage,
  RawAttachment,
  RawChannel,
  RawGuild,
  RawReady,
  SendMessagePayload,
} from "./types/api.js";
