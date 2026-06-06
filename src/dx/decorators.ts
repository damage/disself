import type { HearComposer, HearCondition } from "../composer/hear.js";
import type { MessageContext } from "../contexts/message.js";

type Handler = (ctx: MessageContext) => unknown | Promise<unknown>;

interface Pending {
  kind: "hear" | "command";
  arg: HearCondition | string;
  method: string;
}

const META = Symbol.for("disself.decorator.handlers");

interface DecoratedClass {
  [META]?: Pending[];
}

export function command(name: string): MethodDecorator {
  return (target, propertyKey) => {
    const ctor = (target as unknown as { constructor: DecoratedClass })
      .constructor;
    if (!ctor[META]) ctor[META] = [];
    ctor[META].push({
      kind: "command",
      arg: name,
      method: String(propertyKey),
    });
  };
}

export function hear(cond: HearCondition): MethodDecorator {
  return (target, propertyKey) => {
    const ctor = (target as unknown as { constructor: DecoratedClass })
      .constructor;
    if (!ctor[META]) ctor[META] = [];
    ctor[META].push({
      kind: "hear",
      arg: cond,
      method: String(propertyKey),
    });
  };
}

export function attachClass<T extends object>(
  bot: HearComposer<MessageContext>,
  instance: T,
): void {
  const ctor = (instance as { constructor: DecoratedClass }).constructor;
  const pending = ctor[META] ?? [];
  for (const p of pending) {
    const handler = (instance as Record<string, unknown>)[p.method] as Handler;
    if (typeof handler !== "function") continue;
    const bound = handler.bind(instance) as Handler;
    if (p.kind === "command") {
      bot.command(p.arg as string, bound);
    } else {
      bot.hear(p.arg as HearCondition, bound);
    }
  }
}
