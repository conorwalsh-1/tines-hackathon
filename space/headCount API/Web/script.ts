// Probe: shows which path/method reached the step, to learn how 3B routes sub-paths.
const raw = await Bun.stdin.text();
const line = raw.split("\r\n")[0];
const body = JSON.stringify({ probe: true, line, ROUTE_PATH: process.env.ROUTE_PATH ?? null });
process.stdout.write(`HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
