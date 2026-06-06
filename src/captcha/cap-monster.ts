import { request } from "undici";
import { sleep } from "../utils/snowflake.js";
import type { CaptchaSolution, CaptchaSolver, CaptchaTask } from "./solver.js";

export interface CapMonsterOptions {
  apiKey: string;
  
  endpoint?: string;
  pollIntervalMs?: number;
  timeoutMs?: number;
}

export class CapMonsterSolver implements CaptchaSolver {
  readonly name = "capmonster";
  constructor(private readonly opts: CapMonsterOptions) {}

  async solve(task: CaptchaTask): Promise<CaptchaSolution> {
    const endpoint = this.opts.endpoint ?? "https://api.capmonster.cloud";
    const taskBody: Record<string, unknown> = {
      type: "HCaptchaTaskProxyless",
      websiteURL: task.url,
      websiteKey: task.sitekey,
    };
    if (task.userAgent) taskBody.userAgent = task.userAgent;
    if (task.rqdata) taskBody.data = task.rqdata;
    if (task.proxy) {
      const u = new URL(task.proxy);
      taskBody.type = "HCaptchaTask";
      taskBody.proxyType = u.protocol.replace(":", "");
      taskBody.proxyAddress = u.hostname;
      taskBody.proxyPort = Number(u.port);
      if (u.username) taskBody.proxyLogin = decodeURIComponent(u.username);
      if (u.password) taskBody.proxyPassword = decodeURIComponent(u.password);
    }

    const create = await request(`${endpoint}/createTask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientKey: this.opts.apiKey,
        task: taskBody,
      }),
    });
    const createJson = (await create.body.json()) as {
      errorId: number;
      errorCode?: string;
      taskId?: number;
    };
    if (createJson.errorId !== 0 || !createJson.taskId) {
      throw new Error(
        `capmonster createTask failed: ${createJson.errorCode ?? "unknown"}`,
      );
    }
    const taskId = createJson.taskId;

    const interval = this.opts.pollIntervalMs ?? 4000;
    const timeout = this.opts.timeoutMs ?? 180_000;
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      await sleep(interval);
      const poll = await request(`${endpoint}/getTaskResult`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientKey: this.opts.apiKey, taskId }),
      });
      const data = (await poll.body.json()) as {
        errorId: number;
        status?: string;
        errorCode?: string;
        solution?: { gRecaptchaResponse?: string; respKey?: string };
      };
      if (data.errorId !== 0) {
        throw new Error(`capmonster error: ${data.errorCode ?? "unknown"}`);
      }
      if (data.status === "ready" && data.solution) {
        const token =
          data.solution.gRecaptchaResponse ?? data.solution.respKey ?? "";
        if (!token) throw new Error("capmonster: empty token in solution");
        return { token };
      }
    }
    throw new Error("capmonster solve timed out");
  }
}
