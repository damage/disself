import { WebSocket, type RawData } from "ws";
import {
  GatewayCloseCode,
  GatewayOpcode,
  type GatewayEventName,
} from "../types/constants.js";
import { TypedEmitter } from "../utils/emitter.js";
import { sleep } from "../utils/snowflake.js";
import {
  buildIdentifyPayload,
  gatewayUrl,
  type IdentifyOptions,
} from "./identify.js";

interface ZlibInflate {
  push: (data: Uint8Array, flag: number) => void;
  result: Uint8Array | null;
  err: number;
  msg: string;
}

interface ZlibSyncModule {
  Inflate: new (opts: { chunkSize?: number }) => ZlibInflate;
  Z_SYNC_FLUSH: number;
}

export interface GatewayPayload {
  op: GatewayOpcode;
  d: unknown;
  s: number | null;
  t: GatewayEventName | null;
}

export interface GatewayEvents {
  open: void;
  ready: unknown;
  dispatch: { event: GatewayEventName; data: unknown };
  close: { code: number; reason: string; willReconnect: boolean };
  error: unknown;
  
  debug: string;
}

export interface ShardOptions extends IdentifyOptions {
  
  autoReconnect?: boolean;
}

export class Shard extends TypedEmitter<GatewayEvents> {
  private ws: WebSocket | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private heartbeatAcked = true;
  private sequence: number | null = null;
  private sessionId: string | null = null;
  private resumeUrl: string | null = null;
  private inflate: ZlibInflate | null = null;
  private zlib: ZlibSyncModule | null = null;
  private closing = false;
  private reconnectAttempts = 0;

  constructor(private readonly options: ShardOptions) {
    super();
  }

  getSessionId(): string | null {
    return this.sessionId;
  }

  getSequence(): number | null {
    return this.sequence;
  }

  async connect(): Promise<void> {
    if (this.options.compress) {
      try {
        const mod = (await import("zlib-sync")) as unknown as
          | ZlibSyncModule
          | { default: ZlibSyncModule };
        this.zlib = "default" in mod ? mod.default : mod;
        this.inflate = new this.zlib.Inflate({ chunkSize: 65535 });
      } catch {
        this.emit("debug", "zlib-sync not installed; disabling compression");
        this.options.compress = false;
      }
    }

    const url = this.resumeUrl ?? gatewayUrl({ compress: !!this.options.compress });
    this.closing = false;
    this.ws = new WebSocket(url);
    this.ws.on("open", () => void this.emit("open", undefined));
    this.ws.on("message", (data, isBinary) =>
      this.handleRaw(data, isBinary).catch((err) => void this.emit("error", err)),
    );
    this.ws.on("close", (code, reason) =>
      this.handleClose(code, reason.toString()),
    );
    this.ws.on("error", (err) => void this.emit("error", err));
  }

  async destroy(code = 1000): Promise<void> {
    this.closing = true;
    this.stopHeartbeat();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close(code);
    }
    this.ws = null;
  }

  send(payload: { op: number; d: unknown }): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error("Cannot send: gateway not open");
    }
    this.ws.send(JSON.stringify(payload));
  }

  private async handleRaw(data: RawData, isBinary: boolean): Promise<void> {
    let raw: string;
    if (this.options.compress && this.inflate && this.zlib && isBinary) {
      const buf = data instanceof Buffer ? data : Buffer.from(data as ArrayBuffer);
      const flush =
        buf.length >= 4 &&
        buf.readUInt32BE(buf.length - 4) === 0x0000ffff;
      this.inflate.push(buf, flush ? this.zlib.Z_SYNC_FLUSH : 0);
      if (!flush || !this.inflate.result) return;
      raw = Buffer.from(this.inflate.result).toString("utf8");
    } else {
      raw = data.toString();
    }

    let payload: GatewayPayload;
    try {
      payload = JSON.parse(raw);
    } catch (err) {
      void this.emit("error", err);
      return;
    }

    if (payload.s !== null) this.sequence = payload.s;

    switch (payload.op) {
      case GatewayOpcode.Hello: {
        const d = payload.d as { heartbeat_interval: number };
        this.startHeartbeat(d.heartbeat_interval);
        if (this.sessionId && this.sequence !== null) {
          this.send({
            op: GatewayOpcode.Resume,
            d: {
              token: this.options.token,
              session_id: this.sessionId,
              seq: this.sequence,
            },
          });
        } else {
          this.send(buildIdentifyPayload(this.options));
        }
        break;
      }
      case GatewayOpcode.HeartbeatAck:
        this.heartbeatAcked = true;
        break;
      case GatewayOpcode.Heartbeat:
        this.sendHeartbeat();
        break;
      case GatewayOpcode.Reconnect:
        await this.reconnect(true);
        break;
      case GatewayOpcode.InvalidSession: {
        const resumable = payload.d === true;
        if (!resumable) {
          this.sessionId = null;
          this.sequence = null;
          this.resumeUrl = null;
        }
        await sleep(1000 + Math.floor(Math.random() * 4000));
        await this.reconnect(true);
        break;
      }
      case GatewayOpcode.Dispatch: {
        const t = payload.t as GatewayEventName;
        if (t === "READY") {
          const d = payload.d as { session_id: string; resume_gateway_url: string };
          this.sessionId = d.session_id;
          this.resumeUrl = d.resume_gateway_url
            ? `${d.resume_gateway_url}/?v=${encodeURIComponent("9")}&encoding=json`
            : null;
          this.reconnectAttempts = 0;
          void this.emit("ready", payload.d);
        }
        if (t === "RESUMED") {
          this.reconnectAttempts = 0;
        }
        void this.emit("dispatch", { event: t, data: payload.d });
        break;
      }
      default:
        void this.emit("debug", `unhandled op ${payload.op}`);
    }
  }

  private startHeartbeat(interval: number): void {
    this.stopHeartbeat();
    
    const jitter = Math.random();
    setTimeout(() => {
      this.sendHeartbeat();
      this.heartbeatTimer = setInterval(() => {
        if (!this.heartbeatAcked) {
          void this.emit("debug", "heartbeat not acked, reconnecting");
          void this.reconnect(true);
          return;
        }
        this.sendHeartbeat();
      }, interval);
    }, interval * jitter);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private sendHeartbeat(): void {
    this.heartbeatAcked = false;
    try {
      this.send({ op: GatewayOpcode.Heartbeat, d: this.sequence });
    } catch {
      
    }
  }

  private async reconnect(resume: boolean): Promise<void> {
    if (!resume) {
      this.sessionId = null;
      this.sequence = null;
      this.resumeUrl = null;
    }
    this.stopHeartbeat();
    if (this.ws) {
      try {
        this.ws.close(4000);
      } catch {

      }
      this.ws = null;
    }
    this.reconnectAttempts++;
    const base = Math.min(30_000, 500 * 2 ** Math.min(this.reconnectAttempts - 1, 6));
    const jitter = Math.floor(Math.random() * 500);
    await sleep(base + jitter);
    if (!this.closing) await this.connect();
  }

  private handleClose(code: number, reason: string): void {
    this.stopHeartbeat();
    const fatal =
      code === GatewayCloseCode.AuthenticationFailed ||
      code === GatewayCloseCode.InvalidApiVersion ||
      code === GatewayCloseCode.InvalidShard ||
      code === GatewayCloseCode.ShardingRequired ||
      code === GatewayCloseCode.DisallowedIntents;
    const willReconnect =
      !this.closing && (this.options.autoReconnect ?? true) && !fatal;
    void this.emit("close", { code, reason, willReconnect });
    if (willReconnect) {
      void this.reconnect(true);
    }
  }
}
