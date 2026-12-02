"use client";
import type { Channel, Guest } from "@/contracts/types";
import { Sheet } from "@/components/ui/Sheet";
import { money } from "@/lib/format";
import { Mail, MessageCircle, MessageSquare, type LucideIcon } from "lucide-react";

// Shared organiser UI. Colours/radii/shadows come from the @theme tokens in globals.css (ink, muted, line, subtle, primary, ok/warn/danger…).
export const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[0.9375rem] font-semibold transition-[background-color,box-shadow,transform,opacity] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50";
export const btnPrimary = `${btn} bg-primary text-white shadow-card hover:bg-ink`;
export const btnSecondary = `${btn} bg-white text-ink ring-1 ring-black/10 shadow-card hover:bg-subtle`;
export const btnSuccess = `${btn} bg-white text-ok ring-1 ring-ok/40 shadow-card hover:bg-ok-bg`;
export const btnGhost = `${btn} text-ink hover:bg-subtle`;
/** Compact row action: 36px visual, 44px hit area. */
export const btnRow = "relative inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-medium text-ink ring-1 ring-black/10 shadow-card transition-[background-color,transform] duration-150 ease-out hover:bg-subtle active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary after:absolute after:-inset-1 after:content-['']";
export const card = "rounded-card bg-white ring-1 ring-black/[0.06] shadow-card";
export const inputCls =
  "min-h-11 w-full min-w-0 rounded-control border border-line-strong bg-white px-3 text-ink transition-[border-color,box-shadow] duration-150 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";
/** Page title, section heading (h2), overline label. */
export const h1Cls = "text-2xl font-semibold tracking-tight text-ink lg:text-3xl";
export const h2Cls = "text-xl font-semibold tracking-tight text-ink";
export const overline = "text-xs font-semibold tracking-wider text-muted uppercase";

export type Tone = "ok" | "warn" | "muted" | "danger";
const PILL: Record<Tone, string> = { ok: "bg-ok-bg text-ok-ink", warn: "bg-warn-bg text-warn-ink", muted: "bg-subtle text-muted-strong", danger: "bg-danger-bg text-danger" };
export function Pill({ tone = "muted", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${PILL[tone]} ${className}`}>{children}</span>;
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80 ${className}`} aria-hidden />;
}

const AVATAR_BG = ["bg-[#E0E7FF] text-[#3730A3]", "bg-[#FCE7F3] text-[#9D174D]", "bg-[#DCFCE7] text-[#166534]", "bg-[#FEF3C7] text-[#92400E]", "bg-[#E0F2FE] text-[#075985]", "bg-[#F3E8FF] text-[#6B21A8]"];
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initials = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  const i = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_BG.length;
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-full font-semibold ${size === "sm" ? "h-7 w-7 text-[11px]" : "h-9 w-9 text-xs"} ${AVATAR_BG[i]}`}>{initials}</span>;
}

export const CHANNEL_ICON: Record<Channel, string> = { email: "✉", sms: "💬", whatsapp: "🟢" }; // legacy text glyphs; prefer <ChannelIcon/>
export const CHANNEL_LUCIDE: Record<Channel, LucideIcon> = { email: Mail, sms: MessageSquare, whatsapp: MessageCircle };
export function ChannelIcon({ channel, size = 16, className = "" }: { channel: Channel; size?: number; className?: string }) {
  const I = CHANNEL_LUCIDE[channel];
  return <I size={size} strokeWidth={2} aria-hidden className={`shrink-0 ${channel === "whatsapp" ? "text-[#1DA851]" : "text-muted"} ${className}`} />;
}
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

export const toneCls = { ok: "text-ok", warn: "text-warn", muted: "text-muted", danger: "text-danger" };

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

export function Empty({ children, icon: Icon, action }: { children: React.ReactNode; icon?: LucideIcon; action?: React.ReactNode }) {
  return (
    <div className={`${card} flex flex-col items-center gap-3 px-6 py-8 text-center`}>
      {Icon && (
        <span className="grid h-12 w-12 place-items-center rounded-full bg-subtle text-muted" aria-hidden>
          <Icon size={22} strokeWidth={1.75} />
        </span>
      )}
      <p className="max-w-xs text-sm text-muted-strong">{children}</p>
      {action}
    </div>
  );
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
