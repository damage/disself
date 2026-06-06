import {
  GATEWAY_ENCODING,
  GATEWAY_VERSION,
  GatewayOpcode,
} from "../types/constants.js";
import {
  DEFAULT_SUPER_PROPERTIES,
  type SuperProperties,
} from "../utils/super-properties.js";

export interface IdentifyOptions {
  token: string;
  superProperties?: SuperProperties;
  
  capabilities?: number;
  
  compress?: boolean;
  presence?: {
    status?: "online" | "idle" | "dnd" | "invisible";
    since?: number;
    activities?: unknown[];
    afk?: boolean;
  };
  clientState?: Record<string, unknown>;
}

export function gatewayUrl(opts: { compress: boolean }): string {
  const params = new URLSearchParams({
    v: String(GATEWAY_VERSION),
    encoding: GATEWAY_ENCODING,
  });
  if (opts.compress) params.set("compress", "zlib-stream");
  return `wss://gateway.discord.gg/?${params.toString()}`;
}

export function buildIdentifyPayload(opts: IdentifyOptions): {
  op: GatewayOpcode.Identify;
  d: Record<string, unknown>;
} {
  const props = opts.superProperties ?? DEFAULT_SUPER_PROPERTIES;
  return {
    op: GatewayOpcode.Identify,
    d: {
      token: opts.token,
      capabilities: opts.capabilities ?? 16381,
      properties: {
        os: props.os,
        browser: props.browser,
        device: props.device,
        system_locale: props.system_locale,
        browser_user_agent: props.browser_user_agent,
        browser_version: props.browser_version,
        os_version: props.os_version,
        referrer: props.referrer,
        referring_domain: props.referring_domain,
        referrer_current: props.referrer_current,
        referring_domain_current: props.referring_domain_current,
        release_channel: props.release_channel,
        client_build_number: props.client_build_number,
        client_event_source: props.client_event_source,
      },
      presence: opts.presence ?? {
        status: "online",
        since: 0,
        activities: [],
        afk: false,
      },
      compress: false,
      client_state: opts.clientState ?? {
        guild_versions: {},
        highest_last_message_id: "0",
        read_state_version: 0,
        user_guild_settings_version: -1,
        user_settings_version: -1,
        private_channels_version: "0",
        api_code_version: 0,
      },
    },
  };
}
