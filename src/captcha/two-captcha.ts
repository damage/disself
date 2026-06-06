import { request } from "undici";
import { sleep } from "../utils/snowflake.js";
import type { CaptchaSolution, CaptchaSolver, CaptchaTask } from "./solver.js";

export interface TwoCaptchaOptions {
  apiKey: string;
  pollIntervalMs?: number;
  timeoutMs?: number;
}

export class TwoCaptchaSolver implements CaptchaSolver {
  readonly name = "2captcha";
  constructor(private readonly opts: TwoCaptchaOptions) {}

  async solve(task: CaptchaTask): Promise<CaptchaSolution> {
    const submitParams = new URLSearchParams({
      key: this.opts.apiKey,
      method: "hcaptcha",
      sitekey: task.sitekey,
      pageurl: task.url,
      json: "1",
    });
    if (task.userAgent) submitParams.set("userAgent", task.userAgent);
    if (task.rqdata) submitParams.set("data", task.rqdata);
    if (task.proxy) {
      const u = new URL(task.proxy);
      submitParams.set("proxy", `${u.username}:${u.password}@${u.host}`);
      submitParams.set("proxytype", u.protocol.replace(":", "").toUpperCase());
    }

    const submit = await request(
      `https://2captcha.com/in.php?${submitParams.toString()}`,
      { method: "GET" },
    );
    const submitJson = (await submit.body.json()) as {
      status: number;
      request: string;
    };
    if (submitJson.status !== 1) {
      throw new Error(`2captcha submit failed: ${submitJson.request}`);
    }
    const id = submitJson.request;

    const interval = this.opts.pollIntervalMs ?? 5000;
    const timeout = this.opts.timeoutMs ?? 180_000;
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      await sleep(interval);
      const poll = await request(
        `https://2captcha.com/res.php?key=${this.opts.apiKey}&action=get&id=${id}&json=1`,
        { method: "GET" },
      );
      const data = (await poll.body.json()) as {
        status: number;
        request: string;
      };
      if (data.status === 1) return { token: data.request };
      if (data.request !== "CAPCHA_NOT_READY") {
        throw new Error(`2captcha error: ${data.request}`);
      }
    }
    throw new Error("2captcha solve timed out");
  }
}
