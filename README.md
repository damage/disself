# disself

typescript library for the discord user-account api. composer-style middleware, contexts, scenes, multi-account orchestrator, captcha pipeline, proxy pool.

## disclaimer

automating user accounts violates discord's terms of service. accounts can be terminated. use only on accounts you can afford to lose.

## install

```bash
npm install disself
```

## quick start

```ts
import { Client } from "disself";

const bot = new Client({ token: process.env.DISCORD_TOKEN! });

bot.on("ready", (user) => console.log(`logged in as ${user.tag}`));

bot.command("!ping", (ctx) => ctx.reply("pong"));
bot.hear(/^hello/i, (ctx) => ctx.reply(`hi, ${ctx.message.author.username}`));

await bot.start();
```

## highlights

- rest client: bucket rate limits, super-properties, captcha retry pipeline
- gateway shard: heartbeat with jitter, resume, optional zlib-stream, smart reconnect with exponential backoff
- composer with `hear()` / `command()` and a middleware chain
- contexts: `MessageContext` (`send`, `reply`, `delete`, `startTyping`), `GuildContext`
- scenes / fsm with memory and redis-compatible storage
- `Client.waitFor("message", filter, timeout)` for awaitable flows
- component interactions: button clicks, select menus, modal submits, slash command invocation as a user
- multi-account `Hub` with a shared proxy pool, captcha solver and rotating client_build_number
- `ProxyPool` with health checks, `BuildNumberFetcher` for fresh fingerprints
- captcha solvers (2captcha, capmonster/capsolver) and a `CaptchaSolver` interface for custom services
- member list aggregator (op 14 lazy guild walking)
- `MessageCollector`, `ReactionCollector`
- builders: embed, file uploads, paginator, cooldowns, scheduler, logger, permissions, markdown helpers
- anti-detect helpers: ua pool, token validator, dcfduid cookie loader
- cli: `disself token-info`, `disself gateway-ping`, `disself build-number`

## multi-account with proxies and captcha

```ts
import { Hub, ProxyPool, TwoCaptchaSolver } from "disself";

const proxies = new ProxyPool({
  proxies: ["http://user:pass@p1:8000", "http://user:pass@p2:8000"],
});
await proxies.checkAll();

const solver = new TwoCaptchaSolver({ apiKey: process.env.TWOCAPTCHA_KEY! });

const hub = new Hub({
  accounts: [{ token: "..." }, { token: "..." }],
  proxyPool: proxies,
  captchaSolver: solver,
});

await hub.init();
await hub.start();

for (const m of hub.clients) {
  m.client.command("!ping", (ctx) => ctx.reply("pong"));
}
```

## scenes

```ts
import { Scenes } from "disself";

const scenes = new Scenes().add({
  id: "ask-name",
  steps: [
    async (ctx) => {
      await ctx.send("What's your name?");
      await ctx.scene.next();
    },
    async (ctx) => {
      await ctx.send(`Hi, ${ctx.text}`);
      await ctx.scene.leave();
    },
  ],
});

bot.use(scenes.middleware());
bot.command("!start", (ctx) => ctx.scene.enter("ask-name"));
```

## component interactions

```ts
import { clickButton, submitSelectMenu } from "disself";

await clickButton(bot, message, "row0_button1");
await submitSelectMenu(bot, message, "row0_select0", ["option_a"]);
```

## decorators

```ts
import { Client, command, hear, attachClass } from "disself";

class Handlers {
  @command("!ping")
  async ping(ctx) { await ctx.reply("pong"); }

  @hear(/^!echo (.+)/i)
  async echo(ctx) { await ctx.reply(ctx.text.replace(/^!echo /, "")); }
}

attachClass(bot, new Handlers());
```

## build

```bash
npm install
npm run build
```

## license

mit.
