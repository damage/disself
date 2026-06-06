/**
 * Advanced example: build-number auto-fetch, proxy pool, captcha, scenes,
 * humanizer, and the multi-account Hub.
 *
 * NOT a runnable demo — meant to show the public API surface.
 */
import {
  BuildNumberFetcher,
  Client,
  Hub,
  Humanizer,
  ProxyPool,
  Scenes,
  TwoCaptchaSolver,
  DEFAULT_SUPER_PROPERTIES,
} from "../dist/index.js";

// --- single-client setup ----------------------------------------------------
const fetcher = new BuildNumberFetcher();
const buildNumber = await fetcher.get();

const solver = new TwoCaptchaSolver({ apiKey: process.env.TWOCAPTCHA_KEY! });

const proxies = new ProxyPool({
  proxies: ["http://user:pass@proxy1:8000", "http://user:pass@proxy2:8000"],
});
await proxies.checkAll();
proxies.startPeriodicCheck();
const proxy = proxies.next();

const bot = new Client({
  token: process.env.DISCORD_TOKEN!,
  superProperties: { ...DEFAULT_SUPER_PROPERTIES, client_build_number: buildNumber },
  dispatcher: proxy?.dispatcher,
  proxyUrl: () => proxy?.entry.url,
  captchaSolver: solver,
});

// --- scenes ----------------------------------------------------------------
const scenes = new Scenes()
  .add({
    id: "ask-name",
    steps: [
      async (ctx) => {
        await ctx.send("What's your name?");
        await ctx.scene.next();
      },
      async (ctx) => {
        ctx.scene.state.name = ctx.text;
        await ctx.send(`Nice to meet you, ${ctx.text}`);
        await ctx.scene!.leave();
      },
    ],
  });
bot.use(scenes.middleware());

// --- humanized commands ----------------------------------------------------
const human = new Humanizer({ cpm: 320, typing: true });

bot.command("!start", async (ctx) => {
  await ctx.scene!.enter("ask-name");
});

bot.hear(/^!slow (.+)/, async (ctx) => {
  const text = ctx.text.replace(/^!slow /, "");
  await human.reply(ctx, text);
});

await bot.start();

// --- multi-account Hub example ---------------------------------------------
const hub = new Hub({
  accounts: [
    { token: "token1" },
    { token: "token2" },
    { token: "token3" },
  ],
  proxyPool: proxies,
  captchaSolver: solver,
  autoBuildNumber: true,
});
await hub.init();
await hub.start([1000, 5000]);

for (const m of hub.clients) {
  m.client.command("!ping", (ctx) => ctx.reply("pong"));
}
