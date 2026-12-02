"use client";
// Typed browser client for our /api/* proxy routes (SHARED §7).
import { useEffect, useRef, useState } from "react";
import type { ApiResult, GuestActions, OrgActions } from "@/contracts/types";
import { BASE } from "@/lib/params";

// The 3B bundle calls the Guest/Organiser API routes directly; Next.js goes through its own /api proxy.
const GUEST = process.env.NEXT_PUBLIC_GUEST_API || `${BASE}/api/guest`;
const ORG = process.env.NEXT_PUBLIC_ORG_API || `${BASE}/api/org`;

async function call<T>(path: string, action: string, data: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, data }), cache: "no-store" });
    const json = (await res.json()) as ApiResult<T>;
    return json && typeof json === "object" && "ok" in json ? json : { ok: false, status: res.status, error: "Unexpected response" };
  } catch {
    return { ok: false, status: 0, error: "Network error — check your connection" };
  }
}

export const guestApi = <A extends keyof GuestActions>(action: A, data: GuestActions[A]["in"]) => call<GuestActions[A]["out"]>(GUEST, action, data);
export const orgApi = <A extends keyof OrgActions>(action: A, data: OrgActions[A]["in"]) => call<OrgActions[A]["out"]>(ORG, action, data);
export const logout = () => call<Record<string, never>>(ORG, "logout", {});

/** Poll an async action every intervalMs until `until(data)` is true, or it errors. Pass fn=null to stop. */
export function usePoll<T>(fn: (() => Promise<ApiResult<T>>) | null, opts: { intervalMs?: number; until: (d: T) => boolean }) {
  const [result, setResult] = useState<ApiResult<T> | null>(null);
  const untilRef = useRef(opts.until);
  untilRef.current = opts.until;
  useEffect(() => {
    if (!fn) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const r = await fn();
      if (stop) return;
      setResult(r);
      if (r.ok && !untilRef.current(r.data)) timer = setTimeout(tick, opts.intervalMs ?? 2000);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [fn, opts.intervalMs]);
  return result;
}
