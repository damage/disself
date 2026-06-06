/**
 * Minimal usage example. Run after `npm run build` with:
 *   DISCORD_TOKEN=... node --experimental-specifier-resolution=node examples/basic.js
 *
 * NOTE: automating user accounts violates Discord's ToS — your account
 * may be terminated. Use only on accounts you are willing to lose.
 */
import { Client } from "../dist/index.js";

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error("Set DISCORD_TOKEN to your user token");
  process.exit(1);
}

const bot = new Client({ token });

bot.on("debug", (msg) => console.log("[debug]", msg));
bot.on("error", (err) => console.error("[error]", err));

bot.on("ready", (user) => {
  console.log(`Logged in as ${user.tag} (${user.id})`);
});

// puregram-style: middleware + command + hear
bot.use(async (ctx, next) => {
  if (ctx.isFromMe) return; // ignore our own messages
  await next();
});

bot.command("!ping", async (ctx) => {
  await ctx.reply("pong");
});

bot.hear(/^!echo (.+)$/i, async (ctx) => {
  const match = ctx.text.match(/^!echo (.+)$/i);
  if (match) await ctx.reply(match[1]);
});

await bot.start();
