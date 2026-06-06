import type { Client } from "../client.js";
import type { Message } from "../structures/message.js";
import { generateNonce } from "../utils/snowflake.js";

export const InteractionType = {
  Ping: 1,
  ApplicationCommand: 2,
  MessageComponent: 3,
  ApplicationCommandAutocomplete: 4,
  ModalSubmit: 5,
} as const;

export const ComponentType = {
  ActionRow: 1,
  Button: 2,
  StringSelect: 3,
  TextInput: 4,
  UserSelect: 5,
  RoleSelect: 6,
  MentionableSelect: 7,
  ChannelSelect: 8,
} as const;

export interface RawComponent {
  type: number;
  custom_id?: string;
  components?: RawComponent[];
  options?: { value: string; label?: string; default?: boolean }[];
  values?: string[];
  style?: number;
  label?: string;
  url?: string;
}

interface MessageRawShape {
  application_id?: string;
  flags?: number;
  components?: RawComponent[];
}

function getRawMessageMeta(message: Message): MessageRawShape {
  const m = message as unknown as { toJSON?: () => MessageRawShape };
  if (typeof m.toJSON === "function") return m.toJSON();
  return message as unknown as MessageRawShape;
}

export interface InteractionRequest {
  application_id: string;
  channel_id: string;
  guild_id?: string;
  type: number;
  data: Record<string, unknown>;
  message_flags?: number;
  message_id?: string;
  nonce: string;
  session_id: string;
}

export async function sendInteraction(
  client: Client,
  body: InteractionRequest,
): Promise<void> {
  await client.rest.post("/interactions", { body });
}

function findCustomId(
  components: RawComponent[] | undefined,
  customId: string,
): RawComponent | null {
  if (!components) return null;
  for (const c of components) {
    if (c.custom_id === customId) return c;
    const inner = findCustomId(c.components, customId);
    if (inner) return inner;
  }
  return null;
}

function requireSession(client: Client): string {
  const sid = client.shard.getSessionId();
  if (!sid) {
    throw new Error("Cannot send interaction: gateway session not established");
  }
  return sid;
}

export async function clickButton(
  client: Client,
  message: Message,
  customId: string,
): Promise<void> {
  const raw = getRawMessageMeta(message);
  if (!raw.application_id) {
    throw new Error("Message has no application_id; cannot interact");
  }
  const target = findCustomId(raw.components, customId);
  if (!target) {
    throw new Error(`Component with custom_id="${customId}" not found`);
  }
  await sendInteraction(client, {
    application_id: raw.application_id,
    channel_id: message.channelId,
    guild_id: message.guildId,
    type: InteractionType.MessageComponent,
    data: {
      component_type: ComponentType.Button,
      custom_id: customId,
    },
    message_flags: raw.flags ?? 0,
    message_id: message.id,
    nonce: generateNonce(),
    session_id: requireSession(client),
  });
}

export async function submitSelectMenu(
  client: Client,
  message: Message,
  customId: string,
  values: string[],
): Promise<void> {
  const raw = getRawMessageMeta(message);
  if (!raw.application_id) {
    throw new Error("Message has no application_id; cannot interact");
  }
  const target = findCustomId(raw.components, customId);
  if (!target) {
    throw new Error(`Select with custom_id="${customId}" not found`);
  }
  await sendInteraction(client, {
    application_id: raw.application_id,
    channel_id: message.channelId,
    guild_id: message.guildId,
    type: InteractionType.MessageComponent,
    data: {
      component_type: target.type,
      custom_id: customId,
      values,
    },
    message_flags: raw.flags ?? 0,
    message_id: message.id,
    nonce: generateNonce(),
    session_id: requireSession(client),
  });
}

export interface ModalField {
  custom_id: string;
  value: string;
}

export async function submitModal(
  client: Client,
  message: Message,
  customId: string,
  fields: ModalField[],
): Promise<void> {
  const raw = getRawMessageMeta(message);
  if (!raw.application_id) {
    throw new Error("Message has no application_id; cannot interact");
  }
  await sendInteraction(client, {
    application_id: raw.application_id,
    channel_id: message.channelId,
    guild_id: message.guildId,
    type: InteractionType.ModalSubmit,
    data: {
      custom_id: customId,
      components: [
        {
          type: ComponentType.ActionRow,
          components: fields.map((f) => ({
            type: ComponentType.TextInput,
            custom_id: f.custom_id,
            value: f.value,
          })),
        },
      ],
    },
    nonce: generateNonce(),
    session_id: requireSession(client),
  });
}

export interface SlashCommandSpec {
  applicationId: string;
  commandId: string;
  commandName: string;
  channelId: string;
  guildId?: string;
  version: string;
  options?: { name: string; type: number; value: unknown }[];
}

export async function invokeSlashCommand(
  client: Client,
  spec: SlashCommandSpec,
): Promise<void> {
  await sendInteraction(client, {
    application_id: spec.applicationId,
    channel_id: spec.channelId,
    guild_id: spec.guildId,
    type: InteractionType.ApplicationCommand,
    data: {
      version: spec.version,
      id: spec.commandId,
      name: spec.commandName,
      type: 1,
      options: spec.options ?? [],
      application_command: {
        id: spec.commandId,
        name: spec.commandName,
        type: 1,
        version: spec.version,
        options: spec.options ?? [],
      },
    },
    nonce: generateNonce(),
    session_id: requireSession(client),
  });
}
