
export type NextFn = () => Promise<void>;
export type Middleware<C> = (ctx: C, next: NextFn) => unknown | Promise<unknown>;

export class Composer<C> {
  protected middlewares: Middleware<C>[] = [];

  use(...mw: Middleware<C>[]): this {
    this.middlewares.push(...mw);
    return this;
  }

  compose(): Middleware<C> {
    const stack = this.middlewares.slice();
    return async (ctx: C, next: NextFn): Promise<void> => {
      let index = -1;
      const dispatch = async (i: number): Promise<void> => {
        if (i <= index) throw new Error("next() called multiple times");
        index = i;
        const fn = i === stack.length ? next : stack[i]!;
        if (!fn) return;
        await fn(ctx, () => dispatch(i + 1));
      };
      await dispatch(0);
    };
  }

  async run(ctx: C): Promise<void> {
    const composed = this.compose();
    await composed(ctx, async () => {
      
    });
  }
}
