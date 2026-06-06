import { request, type Dispatcher } from "undici";
import type { CaptchaSolver } from "../captcha/solver.js";
import { API_BASE } from "../types/constants.js";
import {
  DEFAULT_SUPER_PROPERTIES,
  DEFAULT_USER_AGENT,
  encodeSuperProperties,
  type SuperProperties,
} from "../utils/super-properties.js";
import { CaptchaRequiredError, HTTPError } from "./errors.js";
import { RateLimitManager } from "./rate-limit.js";
import { getBucketRoute } from "./routes.js";

export interface RestOptions {
  token: string;
  userAgent?: string;
  superProperties?: SuperProperties;
  locale?: string;
  
  dispatcher?: Dispatcher;
  
  proxyUrl?: () => string | undefined;
  
  headers?: Record<string, string>;
  
  captchaSolver?: CaptchaSolver;
  
  maxCaptchaRetries?: number;
}

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  reason?: string;
  headers?: Record<string, string>;
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export class RestClient {
  private readonly token: string;
  private readonly userAgent: string;
  private superProperties: SuperProperties;
  private superPropertiesB64: string;
  private readonly locale: string;
  private dispatcher?: Dispatcher;
  private readonly proxyUrl?: () => string | undefined;
  private readonly extraHeaders: Record<string, string>;
  private readonly rateLimit = new RateLimitManager();
  private readonly captchaSolver?: CaptchaSolver;
  private readonly maxCaptchaRetries: number;

  constructor(opts: RestOptions) {
    this.token = opts.token;
    this.userAgent = opts.userAgent ?? DEFAULT_USER_AGENT;
    this.superProperties = opts.superProperties ?? DEFAULT_SUPER_PROPERTIES;
    this.superPropertiesB64 = encodeSuperProperties(this.superProperties);
    this.locale = opts.locale ?? "en-US";
    this.dispatcher = opts.dispatcher;
    this.proxyUrl = opts.proxyUrl;
    this.extraHeaders = opts.headers ?? {};
    this.captchaSolver = opts.captchaSolver;
    this.maxCaptchaRetries = opts.maxCaptchaRetries ?? 1;
  }

  setSuperProperties(props: SuperProperties): void {
    this.superProperties = props;
    this.superPropertiesB64 = encodeSuperProperties(props);
  }

  setDispatcher(dispatcher: Dispatcher | undefined): void {
    this.dispatcher = dispatcher;
  }

  get<T>(path: string, opts?: RequestOptions): Promise<T> {
    return this.request<T>("GET", path, opts);
  }
  post<T>(path: string, opts?: RequestOptions): Promise<T> {
    return this.request<T>("POST", path, opts);
  }
  patch<T>(path: string, opts?: RequestOptions): Promise<T> {
    return this.request<T>("PATCH", path, opts);
  }
  put<T>(path: string, opts?: RequestOptions): Promise<T> {
    return this.request<T>("PUT", path, opts);
  }
  delete<T>(path: string, opts?: RequestOptions): Promise<T> {
    return this.request<T>("DELETE", path, opts);
  }

  private async request<T>(
    method: Method,
    path: string,
    opts: RequestOptions = {},
  ): Promise<T> {
    const routeKey = `${method} ${getBucketRoute(method, path)}`;
    return this.rateLimit.run(routeKey, () =>
      this.executeWithCaptcha<T>(method, path, routeKey, opts),
    );
  }

  private async executeWithCaptcha<T>(
    method: Method,
    path: string,
    routeKey: string,
    opts: RequestOptions,
  ): Promise<T> {
    let captchaRetries = 0;
    let extraHeaders: Record<string, string> = {};

    while (true) {
      try {
        return await this.execute<T>(method, path, routeKey, {
          ...opts,
          headers: { ...(opts.headers ?? {}), ...extraHeaders },
        });
      } catch (err) {
        if (
          err instanceof CaptchaRequiredError &&
          this.captchaSolver &&
          captchaRetries < this.maxCaptchaRetries
        ) {
          captchaRetries++;
          const sitekey =
            err.captchaSitekey ?? "f5561ba9-8f1e-40ca-9b5b-a0b3f719ef34";
          const solution = await this.captchaSolver.solve({
            sitekey,
            url: "https://discord.com",
            rqdata: (err.body as { captcha_rqdata?: string })?.captcha_rqdata,
            userAgent: this.userAgent,
            proxy: this.proxyUrl?.(),
          });
          extraHeaders = {
            "X-Captcha-Key": solution.token,
            ...(solution.rqdata ? { "X-Captcha-Rqtoken": solution.rqdata } : {}),
          };
          continue;
        }
        throw err;
      }
    }
  }

  private async execute<T>(
    method: Method,
    path: string,
    routeKey: string,
    opts: RequestOptions,
  ): Promise<T> {
    const url = new URL(API_BASE + path);
    if (opts.query) {
      for (const [k, v] of Object.entries(opts.query)) {
        if (v !== undefined) url.searchParams.set(k, String(v));
      }
    }

    const headers: Record<string, string> = {
      Authorization: this.token,
      "User-Agent": this.userAgent,
      "X-Super-Properties": this.superPropertiesB64,
      "X-Discord-Locale": this.locale,
      "X-Debug-Options": "bugReporterEnabled",
      Accept: "*/*",
      "Accept-Language": this.locale,
      Origin: "https://discord.com",
      Referer: "https://discord.com/channels/@me",
      ...this.extraHeaders,
      ...(opts.headers ?? {}),
    };

    let body: string | undefined;
    if (opts.body !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(opts.body);
    }
    if (opts.reason) {
      headers["X-Audit-Log-Reason"] = encodeURIComponent(opts.reason);
    }

    const res = await request(url, {
      method,
      headers,
      body,
      dispatcher: this.dispatcher,
    });

    const responseHeaders = new Headers();
    for (const [k, v] of Object.entries(res.headers)) {
      if (Array.isArray(v)) responseHeaders.set(k, v.join(", "));
      else if (v !== undefined) responseHeaders.set(k, String(v));
    }
    this.rateLimit.applyHeaders(routeKey, responseHeaders);

    const text = await res.body.text();
    const parsed: unknown = text.length > 0 ? safeJson(text) : undefined;

    if (res.statusCode === 429) {
      const data = parsed as { retry_after?: number; global?: boolean };
      const retry = data?.retry_after ?? 1;
      await new Promise((r) => setTimeout(r, retry * 1000));
      return this.execute<T>(method, path, routeKey, opts);
    }

    if (res.statusCode >= 400) {
      const data = parsed as Record<string, unknown> | undefined;
      if (data && Array.isArray(data.captcha_key)) {
        throw new CaptchaRequiredError(method, path, data);
      }
      throw new HTTPError(method, path, res.statusCode, parsed);
    }

    return parsed as T;
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
