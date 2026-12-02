// Raw HTTP in/out for 3B route steps: the request arrives on stdin, the response goes to stdout.
export interface ParsedRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: Record<string, string>;
  body: string;
}

export async function parseRequest(): Promise<ParsedRequest> {
  const raw = await Bun.stdin.text();
  const sep = raw.indexOf("\r\n\r\n");
  const head = sep === -1 ? raw : raw.slice(0, sep);
  const body = sep === -1 ? "" : raw.slice(sep + 4);
  const lines = head.split("\r\n");
  const [method = "GET", target = "/"] = (lines[0] ?? "").split(" ");
  const headers: Record<string, string> = {};
  for (const line of lines.slice(1)) {
    const i = line.indexOf(":");
    if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  const url = new URL(target, "http://localhost");
  return { method: method.toUpperCase(), path: url.pathname, query: url.searchParams, headers, body };
}

const STATUS: Record<number, string> = { 200: "OK", 400: "Bad Request", 401: "Unauthorized", 404: "Not Found", 405: "Method Not Allowed", 500: "Internal Server Error" };

export function respond(status: number, data: unknown, extra: Record<string, string> = {}): never {
  const payload = JSON.stringify(data);
  const head = [
    `HTTP/1.1 ${status} ${STATUS[status] ?? "OK"}`,
    "Content-Type: application/json; charset=utf-8",
    "Cache-Control: no-store",
    `Content-Length: ${Buffer.byteLength(payload)}`,
    ...Object.entries(extra).map(([k, v]) => `${k}: ${v}`),
    "",
    "",
  ].join("\r\n");
  process.stdout.write(head + payload);
  process.exit(0);
}
