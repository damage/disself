#!/usr/bin/env node

import { request } from "undici";
import { validateToken } from "../anti-detect/token-validator.js";
import { BuildNumberFetcher } from "../utils/build-number.js";

async function tokenInfo(token: string): Promise<void> {
  const info = await validateToken(token);
  if (!info) {
    process.stderr.write("Invalid or revoked token\n");
    process.exit(2);
  }
  process.stdout.write(JSON.stringify(info, null, 2) + "\n");
}

async function gatewayPing(): Promise<void> {
  const res = await request("https://discord.com/api/v9/gateway");
  const body = (await res.body.json()) as { url: string };
  process.stdout.write(`Gateway URL: ${body.url}\n`);
}

async function buildNumber(): Promise<void> {
  const f = new BuildNumberFetcher();
  const n = await f.get();
  process.stdout.write(`client_build_number = ${n}\n`);
}

async function main(): Promise<void> {
  const [, , cmd, arg1] = process.argv;
  switch (cmd) {
    case "token-info":
      if (!arg1) {
        process.stderr.write("Usage: disself token-info <token>\n");
        process.exit(1);
      }
      await tokenInfo(arg1);
      break;
    case "gateway-ping":
      await gatewayPing();
      break;
    case "build-number":
      await buildNumber();
      break;
    default:
      process.stderr.write(
        "disself CLI\n" +
          "Commands:\n" +
          "  token-info <token>   Validate token, print user info\n" +
          "  gateway-ping         Resolve current gateway URL\n" +
          "  build-number         Fetch current Discord client build number\n",
      );
      process.exit(cmd ? 1 : 0);
  }
}

void main().catch((err) => {
  
  console.error(err);
  process.exit(1);
});
