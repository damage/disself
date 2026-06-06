
export class CooldownManager {
  private map = new Map<string, number>();

  constructor(private readonly defaultMs: number) {}

  remaining(key: string): number {
    const exp = this.map.get(key);
    if (!exp) return 0;
    const left = exp - Date.now();
    if (left <= 0) {
      this.map.delete(key);
      return 0;
    }
    return left;
  }

  hit(key: string, ms?: number): boolean {
    const left = this.remaining(key);
    if (left > 0) return false;
    this.map.set(key, Date.now() + (ms ?? this.defaultMs));
    return true;
  }

  reset(key: string): void {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}
