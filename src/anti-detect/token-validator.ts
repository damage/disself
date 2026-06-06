import { request, type Dispatcher } from "undici";
import { API_BASE } from "../types/constants.js";
import type { RawUser } from "../types/api.js";

export interface TokenInfo {
  user: RawUser;
  hasMfa: boolean;
  
  email?: string | null;
  phone?: string | null;
  premiumType?: number;
}

export async function validateToken(
  token: string,
  opts: { dispatcher?: Dispatcher; userAgent?: string } = {},
): Promise<TokenInfo | null> {
  try {
    const res = await request(`${API_BASE}/users/@me`, {
      method: "GET",
      headers: {
        Authorization: token,
        "User-Agent":
          opts.userAgent ??
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      },
      dispatcher: opts.dispatcher,
    });
    if (res.statusCode !== 200) {
      await res.body.dump();
      return null;
    }
    const user = (await res.body.json()) as RawUser & {
      mfa_enabled?: boolean;
      email?: string | null;
      phone?: string | null;
      premium_type?: number;
    };
    return {
      user,
      hasMfa: user.mfa_enabled ?? false,
      email: user.email ?? null,
      phone: user.phone ?? null,
      premiumType: user.premium_type,
    };
  } catch {
    return null;
  }
}
