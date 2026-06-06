import { request, type Dispatcher } from "undici";

export async function fetchDcfCookies(
  opts: { dispatcher?: Dispatcher; userAgent?: string } = {},
): Promise<string | null> {
  try {
    const res = await request("https://discord.com/api/v9/experiments", {
      method: "GET",
      headers: {
        "User-Agent":
          opts.userAgent ??
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "*/*",
      },
      dispatcher: opts.dispatcher,
    });
    await res.body.dump();
    const setCookie = res.headers["set-cookie"];
    const arr = Array.isArray(setCookie)
      ? setCookie
      : setCookie
        ? [setCookie]
        : [];
    if (arr.length === 0) return null;
    const pairs = arr.map((c) => c.split(";")[0]!.trim()).filter(Boolean);
    return pairs.join("; ");
  } catch {
    return null;
  }
}
