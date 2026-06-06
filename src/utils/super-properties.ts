
export interface SuperProperties {
  os: string;
  browser: string;
  device: string;
  system_locale: string;
  browser_user_agent: string;
  browser_version: string;
  os_version: string;
  referrer: string;
  referring_domain: string;
  referrer_current: string;
  referring_domain_current: string;
  release_channel: "stable" | "ptb" | "canary";
  client_build_number: number;
  client_event_source: null;
}

export const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export const DEFAULT_SUPER_PROPERTIES: SuperProperties = {
  os: "Windows",
  browser: "Chrome",
  device: "",
  system_locale: "en-US",
  browser_user_agent: DEFAULT_USER_AGENT,
  browser_version: "120.0.0.0",
  os_version: "10",
  referrer: "",
  referring_domain: "",
  referrer_current: "",
  referring_domain_current: "",
  release_channel: "stable",

  client_build_number: 280631,
  client_event_source: null,
};

export function encodeSuperProperties(props: SuperProperties): string {
  return Buffer.from(JSON.stringify(props), "utf8").toString("base64");
}
