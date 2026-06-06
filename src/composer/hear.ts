import type { Message } from "../structures/message.js";
import { Composer, type Middleware, type NextFn } from "./composer.js";

export type HearCondition =
  | string
  | RegExp
  | ((text: string, ctx: { message: Message }) => boolean | Promise<boolean>);

interface HasMessage {
  message: Message;
}

function matches(
  cond: HearCondition,
  text: string,
  ctx: HasMessage,
): boolean | Promise<boolean> {
  if (typeof cond === "string") return text === cond;
  if (cond instanceof RegExp) return cond.test(text);
  return cond(text, ctx);
}

export class HearComposer<C extends HasMessage> extends Composer<C> {
  hear(
    conditions: HearCondition | HearCondition[],
    ...handlers: Middleware<C>[]
  ): this {
    const list = Array.isArray(conditions) ? conditions : [conditions];
    const guard: Middleware<C> = async (ctx, next) => {
      const text = ctx.message.content ?? "";
      for (const cond of list) {
        const ok = await matches(cond, text, ctx);
        if (ok) {
          const inner = new Composer<C>();
          inner.use(...handlers);
          await inner.run(ctx);
          return;
        }
      }
      await next();
    };
    this.use(guard);
    return this;
  }

  command(name: string, ...handlers: Middleware<C>[]): this {
    return this.hear(
      (text) => text === name || text.startsWith(`${name} `),
      ...handlers,
    );
  }
}

export type { Middleware, NextFn };
