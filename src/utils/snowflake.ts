export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const DISCORD_EPOCH = 1420070400000n;

export function snowflake(date: Date | number = Date.now()): string {
  const ts = typeof date === "number" ? BigInt(date) : BigInt(date.getTime());
  return ((ts - DISCORD_EPOCH) << 22n).toString();
}

export function snowflakeToDate(id: string): Date {
  const ts = (BigInt(id) >> 22n) + DISCORD_EPOCH;
  return new Date(Number(ts));
}

export function generateNonce(): string {
  return snowflake();
}
