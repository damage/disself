import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import type { ClientOptions } from "../client.js";

export interface DiskConfig {
  token?: string;
  proxies?: string[];
  
  superProperties?: Partial<ClientOptions["superProperties"]>;
  
  compress?: boolean;
  
  capabilities?: number;
  
  accounts?: { token: string; proxyUrl?: string }[];
}

export async function loadConfig(
  path: string,
  envPrefix = "DISSELF_",
): Promise<DiskConfig> {
  let cfg: DiskConfig = {};
  if (existsSync(path)) {
    const text = await readFile(path, "utf8");
    cfg = JSON.parse(text) as DiskConfig;
  }

  const envToken = process.env[`${envPrefix}TOKEN`];
  if (envToken) cfg.token = envToken;

  const envProxies = process.env[`${envPrefix}PROXIES`];
  if (envProxies) cfg.proxies = envProxies.split(",").map((s) => s.trim());

  return cfg;
}
