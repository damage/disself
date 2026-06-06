import type { Client } from "../client.js";
import type { RawMember } from "../types/api.js";
import {
  buildLazyRequest,
  buildMemberRanges,
} from "./lazy-guild.js";
import { sleep } from "../utils/snowflake.js";

interface MemberListOp {
  op: "SYNC" | "INVALIDATE" | "INSERT" | "UPDATE" | "DELETE";
  range?: [number, number];
  items?: { member?: RawMember; group?: { id: string; count: number } }[];
}

interface MemberListUpdate {
  guild_id: string;
  groups: { id: string; count: number }[];
  ops: MemberListOp[];
  member_count: number;
  online_count: number;
}

export class MemberListAggregator {
  private members = new Map<string, RawMember>();
  private done = false;
  private resolveFn!: (members: RawMember[]) => void;
  private listener?: (payload: { event: string; data: unknown }) => void;

  constructor(
    private readonly client: Client,
    private readonly opts: {
      guildId: string;
      channelId: string;
      memberCount: number;
      throttleMs?: number;
    },
  ) {}

  async run(): Promise<RawMember[]> {
    this.listener = ({ event, data }): void => {
      if (event !== "GUILD_MEMBER_LIST_UPDATE") return;
      const upd = data as MemberListUpdate;
      if (upd.guild_id !== this.opts.guildId) return;
      for (const op of upd.ops) {
        if (op.op === "SYNC" && op.items) {
          for (const it of op.items) {
            if (it.member?.user) this.members.set(it.member.user.id, it.member);
          }
        }
      }
    };
    this.client.on("raw", this.listener);

    const chunks = buildMemberRanges(this.opts.memberCount);
    const throttle = this.opts.throttleMs ?? 750;
    for (const ranges of chunks) {
      this.client.shard.send(
        buildLazyRequest({
          guildId: this.opts.guildId,
          channels: { [this.opts.channelId]: ranges },
        }),
      );
      await sleep(throttle);
    }
    
    await sleep(2000);

    return new Promise<RawMember[]>((resolve) => {
      this.resolveFn = resolve;
      this.finish();
    });
  }

  private finish(): void {
    if (this.done) return;
    this.done = true;
    if (this.listener) this.client.off("raw", this.listener);
    this.resolveFn(Array.from(this.members.values()));
  }
}
