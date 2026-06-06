
import {
  DEFAULT_SUPER_PROPERTIES,
  type SuperProperties,
} from "../utils/super-properties.js";

export const USER_AGENTS: string[] = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
];

export function randomUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]!;
}

export function superPropertiesFromUA(ua: string): SuperProperties {
  const props = { ...DEFAULT_SUPER_PROPERTIES, browser_user_agent: ua };
  const chrome = ua.match(/Chrome\/(\d+\.\d+\.\d+\.\d+)/);
  if (chrome) props.browser_version = chrome[1]!;
  if (ua.includes("Windows")) {
    props.os = "Windows";
    props.os_version = "10";
  } else if (ua.includes("Mac OS X")) {
    props.os = "Mac OS X";
    const m = ua.match(/Mac OS X (\d+_\d+(_\d+)?)/);
    if (m) props.os_version = m[1]!.replace(/_/g, ".");
  } else if (ua.includes("Linux")) {
    props.os = "Linux";
    props.os_version = "";
  }
  return props;
}
