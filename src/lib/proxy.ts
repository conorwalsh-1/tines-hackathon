// Server-only: forward an action to Tines, or to the in-memory mocks (SHARED §3, §7).
import type { ApiResult } from "@/contracts/types";

const forcedMocks = () => new Set((process.env.MOCK_ACTIONS ?? "").split(",").map((s) => s.trim()).filter(Boolean));

export function shouldMock(action: string, url: string | undefined) {
  return !url || process.env.USE_MOCKS === "true" || forcedMocks().has(action);
}

export async function forwardToTines(url: string, secret: string | undefined, body: { action: string; data: unknown; session_token?: string }): Promise<ApiResult<unknown>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(secret ? { Authorization: `Bearer ${secret}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
      cache: "no-store",
    });
    const text = await res.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return { ok: false, status: 502, error: `Bad response from Tines (${res.status})` };
    }
    if (json && typeof json === "object" && "ok" in json) return json as ApiResult<unknown>;
    return { ok: false, status: 502, error: "Unexpected response shape from Tines" };
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return { ok: false, status: timeout ? 504 : 502, error: timeout ? "Tines took too long" : "Couldn't reach Tines" };
  }
}

export const httpStatus = (r: ApiResult<unknown>) => (r.ok ? 200 : r.status || 500);
