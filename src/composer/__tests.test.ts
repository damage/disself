import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Composer } from "./composer.js";
import { HearComposer } from "./hear.js";

test("composer: middleware order", async () => {
  const c = new Composer<{ trace: string[] }>();
  c.use(async (ctx, next) => {
    ctx.trace.push("a-in");
    await next();
    ctx.trace.push("a-out");
  });
  c.use(async (ctx, next) => {
    ctx.trace.push("b");
    await next();
  });
  const ctx = { trace: [] as string[] };
  await c.run(ctx);
  assert.deepEqual(ctx.trace, ["a-in", "b", "a-out"]);
});

test("composer: next() can only be called once", async () => {
  const c = new Composer<{ n: number }>();
  c.use(async (_ctx, next) => {
    await next();
    await next();
  });
  await assert.rejects(() => c.run({ n: 0 }), /next\(\) called multiple times/);
});

test("hear: regex match wins", async () => {
  const c = new HearComposer<{ message: { content: string }; hits: string[] }>();
  c.hear(/^hi/i, async (ctx) => {
    ctx.hits.push("hi");
  });
  c.hear("ping", async (ctx) => {
    ctx.hits.push("ping");
  });
  const a = { message: { content: "Hi there" }, hits: [] as string[] };
  await c.run(a);
  assert.deepEqual(a.hits, ["hi"]);
  const b = { message: { content: "ping" }, hits: [] as string[] };
  await c.run(b);
  assert.deepEqual(b.hits, ["ping"]);
});
