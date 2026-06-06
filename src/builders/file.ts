import { readFile } from "node:fs/promises";
import { basename } from "node:path";

export interface FileAttachment {
  name: string;
  data: Buffer;
  contentType?: string;
}

export async function fileFromPath(
  path: string,
  opts: { name?: string; contentType?: string } = {},
): Promise<FileAttachment> {
  const data = await readFile(path);
  return {
    name: opts.name ?? basename(path),
    data,
    contentType: opts.contentType,
  };
}

export function buildMultipart(
  payload: Record<string, unknown>,
  files: FileAttachment[],
): { headers: Record<string, string>; body: Buffer } {
  const boundary = `----disself${Date.now()}${Math.random().toString(16).slice(2)}`;
  const parts: Buffer[] = [];

  const push = (s: string): void => {
    parts.push(Buffer.from(s, "utf8"));
  };

  push(`--${boundary}\r\n`);
  push(`Content-Disposition: form-data; name="payload_json"\r\n`);
  push(`Content-Type: application/json\r\n\r\n`);
  push(JSON.stringify(payload));
  push(`\r\n`);

  files.forEach((file, i) => {
    push(`--${boundary}\r\n`);
    push(
      `Content-Disposition: form-data; name="files[${i}]"; filename="${file.name}"\r\n`,
    );
    push(`Content-Type: ${file.contentType ?? "application/octet-stream"}\r\n\r\n`);
    parts.push(file.data);
    push(`\r\n`);
  });

  push(`--${boundary}--\r\n`);

  return {
    headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
    body: Buffer.concat(parts),
  };
}
