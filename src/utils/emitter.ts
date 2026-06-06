
type Listener<T = any> = (payload: T) => void | Promise<void>;

export class TypedEmitter<Events extends Record<string, any>> {
  private listeners = new Map<keyof Events, Set<Listener>>();

  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>): this {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener);
    return this;
  }

  once<K extends keyof Events>(event: K, listener: Listener<Events[K]>): this {
    const wrap: Listener<Events[K]> = async (payload) => {
      this.off(event, wrap);
      await listener(payload);
    };
    return this.on(event, wrap);
  }

  off<K extends keyof Events>(event: K, listener: Listener<Events[K]>): this {
    this.listeners.get(event)?.delete(listener as Listener);
    return this;
  }

  async emit<K extends keyof Events>(
    event: K,
    payload: Events[K],
  ): Promise<void> {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    
    const fns = Array.from(set);
    for (const fn of fns) {
      try {
        await fn(payload);
      } catch (err) {
        
        const errorSet = this.listeners.get("error" as keyof Events);
        if (errorSet && errorSet.size > 0 && event !== ("error" as keyof Events)) {
          for (const efn of errorSet) {
            try {
              await efn(err);
            } catch {
              
            }
          }
        } else {
          
          console.error("[disself] unhandled listener error:", err);
        }
      }
    }
  }
}
