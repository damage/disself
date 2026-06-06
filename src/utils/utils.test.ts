import { strict as assert } from "node:assert";
import { test } from "node:test";
import { snowflake, snowflakeToDate, generateNonce } from "./snowflake.js";

test("snowflake roundtrip", () => {
  const t = new Date("2024-01-01T00:00:00Z");
  const id = snowflake(t);
  const back = snowflakeToDate(id);
  assert.equal(back.getTime(), t.getTime());
});

test("nonce is a numeric string", () => {
  const n = generateNonce();
  assert.match(n, /^\d+$/);
});
