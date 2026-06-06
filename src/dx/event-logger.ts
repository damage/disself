import type { Client } from "../client.js";
import type { Logger } from "../builders/logger.js";

export function attachEventLogger(client: Client, logger?: Logger): void {
  client.on("raw", ({ event, data }) => {
    const summary =
      typeof data === "object" && data !== null
        ? Object.keys(data as object).slice(0, 5).join(",")
        : typeof data;
    if (logger) logger.debug(`gateway dispatch ${event}`, summary);
    else
      
      console.log(`[gw] ${event} ${summary}`);
  });
  client.on("close", ({ code, reason, willReconnect }) => {
    const msg = `gateway close code=${code} reason="${reason}" reconnect=${willReconnect}`;
    if (logger) logger.warn(msg);
    else
      
      console.warn(`[gw] ${msg}`);
  });
}
