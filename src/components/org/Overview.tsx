"use client";
import { useEffect, useRef, useState } from "react";
import type { DashboardView, Guest } from "@/contracts/types";
import { money } from "@/lib/format";
import { btnSecondary, card, CHANNEL_LABEL } from "./ui";
import { channelFor } from "@/lib/rules";

function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const [flash, setFlash] = useState(false);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value) return;
    if (value > from) {
      setFlash(true);
      setTimeout(() => setFlash(false), 1200);
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value);
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 600);
      setShown(Math.round(from + (value - from) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return { shown, flash };
}

export function StatTiles({ view, onFilter }: { view: DashboardView; onFilter: (f: string) => void }) {
  const s = view.stats;
  const plus = s.headcount - s.yes;
  const collected = useCountUp(s.collected_cents);
  const noReply = view.guests.filter((g) => g.invited_at && g.rsvp === "pending").length;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <button className={`${card} p-4 text-left`} onClick={() => onFilter("going")}>
        <p className="text-sm font-medium text-[#6B7280]">Going</p>
        <p className="text-[32px] leading-tight font-bold tabular-nums">
          {s.yes}
          {plus > 0 && <span className="ml-1 text-lg text-[#6B7280]">(+{plus})</span>}
        </p>
        <p className="text-sm text-[#6B7280]">{s.headcount} people</p>
      </button>
      <div className={`${card} p-4 transition-[border-color,box-shadow] ${collected.flash ? "border-[#15803D] shadow-[0_0_0_3px_rgba(21,128,61,.25)]" : ""}`} aria-live="polite">
        <p className="text-sm font-medium text-[#6B7280]">Collected</p>
        <p className="text-[32px] leading-tight font-bold tabular-nums">{money(collected.shown)}</p>
        <p className={`text-sm ${s.owed_cents ? "text-[#B45309]" : "text-[#15803D]"}`}>{s.owed_cents ? `⏳ ${money(s.owed_cents)} owed` : "✓ All paid"}</p>
      </div>
      <button className={`${card} p-4 text-left`} onClick={() => onFilter("noreply")}>
        <p className="text-sm font-medium text-[#6B7280]">No reply</p>
        <p className="text-2xl font-bold tabular-nums">{noReply}</p>
      </button>
      <button className={`${card} p-4 text-left`} onClick={() => onFilter("maybe")}>
        <p className="text-sm font-medium text-[#6B7280]">Maybe</p>
        <p className="text-2xl font-bold tabular-nums">{s.maybe}</p>
      </button>
    </div>
  );
}

type Row = { g: Guest; icon: string; reason: string; kind: "owes" | "cash" | "noreply" | "notinvited" | "refund" };

export function attentionRows(guests: Guest[]): Row[] {
  const rows: Row[] = [];
  const add = (kind: Row["kind"], icon: string, pred: (g: Guest) => boolean, reason: (g: Guest) => string) => guests.filter(pred).forEach((g) => rows.push({ g, icon, kind, reason: reason(g) }));
  add("owes", "⏳", (g) => g.rsvp === "yes" && g.payment_status === "unpaid" && g.payment_method !== "cash", (g) => `Owes ${money(g.amount_due_cents)} online`);
  add("cash", "💶", (g) => g.rsvp === "yes" && g.payment_status === "unpaid" && g.payment_method === "cash", (g) => `Cash ${money(g.amount_due_cents)}`);
  add("noreply", "?", (g) => !!g.invited_at && g.rsvp === "pending", () => "No reply");
  add("notinvited", "✉", (g) => !g.invited_at && g.rsvp === "pending", () => "Not invited");
  add("refund", "↩", (g) => g.payment_status === "refund_due", (g) => `Refund due ${money(g.amount_due_cents)}`);
  return rows;
}

export function Attention({ view, onNudge, onCash, onSend, onSeeAll, onAddGuests }: { view: DashboardView; onNudge: (g: Guest) => void; onCash: (g: Guest) => void; onSend: (g: Guest) => void; onSeeAll: () => void; onAddGuests: () => void }) {
  const rows = attentionRows(view.guests);
  return (
    <section aria-labelledby="att-h">
      <h2 id="att-h" className="mb-2 text-lg font-semibold">
        Needs attention ({rows.length})
      </h2>
      {!view.guests.length ? (
        <div className={`${card} p-5 text-center`}>
          <p className="text-[#6B7280]">Add guests to get started</p>
          <button className={`${btnSecondary} mt-3`} onClick={onAddGuests}>
            + Add guests
          </button>
        </div>
      ) : !rows.length ? (
        <p className={`${card} p-4 font-medium text-[#15803D]`}>✓ All sorted. Everyone has replied and paid.</p>
      ) : (
        <ul className={`${card} divide-y divide-[#E5E7EB]`}>
          {rows.slice(0, 6).map(({ g, icon, reason, kind }) => (
            <li key={`${kind}-${g.guest_id}`} className="flex items-center justify-between gap-3 px-4 py-3 motion-safe:animate-[fade_200ms]">
              <div className="flex min-w-0 items-center gap-3">
                <span aria-hidden className="w-6 text-center text-lg">
                  {icon}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{g.name}</p>
                  <p className="text-sm text-[#6B7280]">{reason}</p>
                </div>
              </div>
              {kind === "owes" && (
                <button className={btnSecondary} aria-label={`Nudge ${g.name}`} onClick={() => onNudge(g)}>
                  Nudge
                </button>
              )}
              {kind === "cash" && (
                <button className={`${btnSecondary} border-[#15803D] text-[#15803D]`} aria-label={`Got ${g.name}'s cash`} onClick={() => onCash(g)}>
                  ✓ Got it
                </button>
              )}
              {kind === "noreply" &&
                (g.phone ? (
                  <a className={btnSecondary} href={`tel:${g.phone}`} aria-label={`Call ${g.name}`}>
                    📞 Call
                  </a>
                ) : (
                  <button className={btnSecondary} onClick={() => onNudge(g)}>Nudge</button>
                ))}
              {kind === "notinvited" && (
                <button className={btnSecondary} aria-label={`Send ${g.name}'s invite by ${CHANNEL_LABEL[channelFor(g)]}`} onClick={() => onSend(g)}>
                  Send
                </button>
              )}
            </li>
          ))}
          {rows.length > 6 && (
            <li>
              <button className="min-h-11 w-full px-4 text-left text-sm font-semibold" onClick={onSeeAll}>
                See all ({rows.length})
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
