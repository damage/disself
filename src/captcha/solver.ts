
export interface CaptchaTask {
  
  sitekey: string;
  
  url: string;
  
  rqdata?: string;
  
  userAgent?: string;
  
  proxy?: string;
}

export interface CaptchaSolution {
  
  token: string;
  
  rqdata?: string;
}

export interface CaptchaSolver {
  readonly name: string;
  solve(task: CaptchaTask): Promise<CaptchaSolution>;
}
