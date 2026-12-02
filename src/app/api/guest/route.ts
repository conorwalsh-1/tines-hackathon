import { NextResponse } from "next/server";
import type { GuestActions } from "@/contracts/types";
import { GUEST_ACTIONS } from "@/lib/actions";
import { forwardToTines, httpStatus, shouldMock } from "@/lib/proxy";
import { mockGuest, setMockOrigin } from "@/mocks/handler";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  setMockOrigin(new URL(req.url).origin);
  const action = body?.action as keyof GuestActions;
  if (!GUEST_ACTIONS.includes(action)) return NextResponse.json({ ok: false, status: 400, error: "Unknown action" }, { status: 400 });
  const url = process.env.TINES_GUEST_API_URL;
  const result = shouldMock(action, url) ? mockGuest(action, body.data) : await forwardToTines(url!, process.env.TINES_GUEST_API_SECRET, { action, data: body.data ?? {} });
  return NextResponse.json(result, { status: httpStatus(result) });
}
