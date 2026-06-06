

export type LogLevel = "trace" | "debug" | "info" | "warn" | "error";

const order: LogLevel[] = ["trace", "debug", "info", "warn", "error"];

const colors: Record<LogLevel, string> = {
  trace: "\x1b[90m",
  debug: "\x1b[36m",
  info: "\x1b[32m",
  warn: "\x1b[33m",
  error: "\x1b[31m",
};

export interface LoggerOptions {
  level?: LogLevel;
  prefix?: string;
  colors?: boolean;
}

export class Logger {
  private threshold: number;

  constructor(private readonly opts: LoggerOptions = {}) {
    this.threshold = order.indexOf(opts.level ?? "info");
  }

  child(prefix: string): Logger {
    return new Logger({
      ...this.opts,
      prefix: this.opts.prefix ? `${this.opts.prefix}/${prefix}` : prefix,
    });
  }

  setLevel(level: LogLevel): void {
    this.threshold = order.indexOf(level);
  }

  trace(...args: unknown[]): void {
    this.log("trace", args);
  }
  debug(...args: unknown[]): void {
    this.log("debug", args);
  }
  info(...args: unknown[]): void {
    this.log("info", args);
  }
  warn(...args: unknown[]): void {
    this.log("warn", args);
  }
  error(...args: unknown[]): void {
    this.log("error", args);
  }

  private log(level: LogLevel, args: unknown[]): void {
    if (order.indexOf(level) < this.threshold) return;
    const ts = new Date().toISOString();
    const useColors = this.opts.colors ?? process.stdout.isTTY ?? false;
    const head = `[${ts}] ${level.toUpperCase().padEnd(5)} ${this.opts.prefix ? `(${this.opts.prefix}) ` : ""}`;
    const tagged = useColors ? `${colors[level]}${head}\x1b[0m` : head;
    if (level === "error" || level === "warn") {
      console.error(tagged, ...args);
    } else {
      console.log(tagged, ...args);
    }
  }
}
