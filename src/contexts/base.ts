import type { Client } from "../client.js";

export abstract class BaseContext {
  constructor(public readonly client: Client) {}
}
