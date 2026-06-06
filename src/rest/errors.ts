export class HTTPError extends Error {
  readonly status: number;
  readonly method: string;
  readonly path: string;
  readonly body: unknown;

  constructor(method: string, path: string, status: number, body: unknown) {
    super(`HTTP ${status} on ${method} ${path}: ${JSON.stringify(body)}`);
    this.name = "HTTPError";
    this.method = method;
    this.path = path;
    this.status = status;
    this.body = body;
  }
}

export class CaptchaRequiredError extends HTTPError {
  readonly captchaKey: string[];
  readonly captchaSitekey?: string;
  readonly captchaService?: string;

  constructor(method: string, path: string, body: Record<string, unknown>) {
    super(method, path, 400, body);
    this.name = "CaptchaRequiredError";
    this.captchaKey = (body.captcha_key as string[]) ?? [];
    this.captchaSitekey = body.captcha_sitekey as string | undefined;
    this.captchaService = body.captcha_service as string | undefined;
  }
}
