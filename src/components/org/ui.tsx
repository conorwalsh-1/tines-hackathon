"use client";
import type { Channel, Guest } from "@/contracts/types";
import { Sheet } from "@/components/ui/Sheet";
import { money } from "@/lib/format";

export const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold disabled:opacity-50";
export const btnPrimary = `${btn} bg-[#1F2937] text-white`;
export const btnSecondary = `${btn} border border-[#E5E7EB] bg-white text-[#111827]`;
export const card = "rounded-xl border border-[#E5E7EB] bg-white";
export const inputCls = "min-h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-[#111827]";

export const CHANNEL_ICON: Record<Channel, string> = { email: "✉", sms: "💬", whatsapp: "🟢" };
export const CHANNEL_LABEL: Record<Channel, string> = { email: "Email", sms: "SMS", whatsapp: "WhatsApp" };

export function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-[#111827]">{text}</span>
      {children}
    </label>
  );
}

/** Short status for a guest: icon + words, never colour alone. */
export function guestStatus(g: Guest, all: Guest[]): { rsvp: string; pay: string | null; tone: "ok" | "warn" | "muted" | "danger" } {
  if (!g.invited_at && g.rsvp === "pending") return { rsvp: "Not invited", pay: null, tone: "muted" };
  if (g.rsvp === "pending") return { rsvp: "? No reply", pay: null, tone: "muted" };
  if (g.rsvp === "maybe") return { rsvp: "? Maybe", pay: null, tone: "muted" };
  if (g.rsvp === "no") return g.payment_status === "refund_due" ? { rsvp: "✕ Not going", pay: `↩ Refund ${money(g.amount_due_cents)}`, tone: "danger" } : { rsvp: "✕ Not going", pay: null, tone: "muted" };
  const by = g.paid_by_guest_id && g.paid_by_guest_id !== g.guest_id ? all.find((x) => x.guest_id === g.paid_by_guest_id)?.name.split(" ")[0] : null;
  const pay =
    g.payment_status === "paid_online" ? (by ? `✓ Paid by ${by}` : "✓ Paid") :
    g.payment_status === "paid_cash" ? "✓ Paid cash" :
    g.payment_status === "not_required" ? null :
    g.payment_method === "cash" ? `💶 Cash ${money(g.amount_due_cents)}` : `⏳ ${money(g.amount_due_cents)}`;
  return { rsvp: "✓ Going", pay, tone: g.payment_status === "unpaid" ? "warn" : "ok" };
}

export const toneCls = { ok: "text-[#15803D]", warn: "text-[#B45309]", muted: "text-[#6B7280]", danger: "text-[#B91C1C]" };

export function ConfirmSheet({ open, title, body, confirm, onConfirm, onClose, busy, extra }: { open: boolean; title: string; body?: React.ReactNode; confirm: string; onConfirm: () => void; onClose: () => void; busy?: boolean; extra?: React.ReactNode }) {
  return (
    <Sheet open={open} onClose={onClose} labelledBy="confirm-h" className="bg-white text-[#111827]">
      <h2 id="confirm-h" className="text-xl font-semibold">
        {title}
      </h2>
      {body && <div className="mt-2 text-[#374151]">{body}</div>}
      <div className="mt-5 flex flex-col gap-2">
        <button className={btnPrimary} onClick={onConfirm} disabled={busy}>
          {busy ? "Working…" : confirm}
        </button>
        {extra}
        <button className={btnSecondary} onClick={onClose}>
          Cancel
        </button>
      </div>
    </Sheet>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-[#D1D5DB] p-6 text-center text-[#6B7280]">{children}</p>;
}

export function ErrorCard({ text, retry }: { text: string; retry: () => void }) {
  return (
    <div className={`${card} p-5 text-center`}>
      <p className="font-medium">{text}</p>
      <button className={`${btnSecondary} mt-3`} onClick={retry}>
        Try again
      </button>
    </div>
  );
}

export function SkeletonRows({ n = 4 }: { n?: number }) {
  return (
    <div className="space-y-2" aria-busy="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="skeleton h-14 w-full" />
      ))}
    </div>
  );
}
