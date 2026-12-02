import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import type { OrgActions } from "@/contracts/types";
import { ORG_ACTIONS } from "@/lib/actions";
import { forwardToTines, httpStatus, shouldMock } from "@/lib/proxy";
import { mockOrg, setMockOrigin } from "@/mocks/handler";

export const dynamic = "force-dynamic";
const COOKIE = "rsvpay_session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  setMockOrigin(new URL(req.url).origin);
  const jar = await cookies();
  if (body?.action === "logout") {
    jar.delete(COOKIE);
    return NextResponse.json({ ok: true, data: {} });
  }
  const action = body?.action as keyof OrgActions;
  if (!ORG_ACTIONS.includes(action)) return NextResponse.json({ ok: false, status: 400, error: "Unknown action" }, { status: 400 });
  const session = jar.get(COOKIE)?.value;
  const url = process.env.TINES_ORG_API_URL;
  const result = shouldMock(action, url)
    ? mockOrg(action, body.data, session)
    : await forwardToTines(url!, process.env.TINES_ORG_API_SECRET, { action, data: body.data ?? {}, session_token: session });

  if (result.ok && (action === "verify_login" || action === "demo_login")) {
    const token = (result.data as { session_token: string }).session_token;
    jar.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  }
  return NextResponse.json(result, { status: httpStatus(result) });
}
