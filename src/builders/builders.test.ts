import { strict as assert } from "node:assert";
import { test } from "node:test";
import { CooldownManager } from "./cooldown.js";
import { Markdown } from "./markdown.js";
import { PermissionsBitField, Permissions } from "./permissions.js";
import { EmbedBuilder } from "./embed.js";

test("cooldown: hit returns true once, then false", () => {
  const cd = new CooldownManager(1000);
  assert.equal(cd.hit("u1"), true);
  assert.equal(cd.hit("u1"), false);
  assert.ok(cd.remaining("u1") > 0);
  cd.reset("u1");
  assert.equal(cd.remaining("u1"), 0);
});

test("markdown: helpers", () => {
  assert.equal(Markdown.bold("x"), "**x**");
  assert.equal(Markdown.code("y", "ts"), "```ts\ny\n```");
  assert.equal(Markdown.user("123"), "<@123>");
  assert.match(Markdown.escape("hello *world*"), /hello \\\*world\\\*/);
});

test("permissions: admin overrides", () => {
  const p = new PermissionsBitField(Permissions.ADMINISTRATOR);
  assert.equal(p.has("MANAGE_GUILD"), true);
  assert.equal(p.has("BAN_MEMBERS"), true);
});

test("permissions: explicit bits", () => {
  const p = new PermissionsBitField(
    Permissions.SEND_MESSAGES | Permissions.VIEW_CHANNEL,
  );
  assert.equal(p.has("SEND_MESSAGES"), true);
  assert.equal(p.has("BAN_MEMBERS"), false);
});

test("embed builder: chainable", () => {
  const e = new EmbedBuilder()
    .setTitle("t")
    .setDescription("d")
    .setColor("#ff0000")
    .addField("k", "v", true)
    .toJSON();
  assert.equal(e.title, "t");
  assert.equal(e.description, "d");
  assert.equal(e.color, 0xff0000);
  assert.deepEqual(e.fields, [{ name: "k", value: "v", inline: true }]);
});
