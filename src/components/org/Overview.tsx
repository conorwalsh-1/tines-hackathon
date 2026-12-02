"use client";
import { useEffect, useRef, useState } from "react";
import type { DashboardView, Guest } from "@/contracts/types";
import { money } from "@/lib/format";
import { Banknote, BellRing, Check, CircleCheck, CircleHelp, Hourglass, MailPlus, Phone, Send, Undo2, UserPlus, Users, type LucideIcon } from "lucide-react";
import { btnPrimary, btnRow, card, CHANNEL_LABEL, Empty, overline, Pill } from "./ui";
import { channelFor } from "@/lib/rules";

function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const [delta, setDelta] = useState<number | null>(null);
  const prev = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value) return;
    if (value > from) {
      setDelta(value - from);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDelta(null), 3000);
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
  return { shown, delta };
}

const tile = `${card} flex flex-col items-start p-3 text-left sm:p-4`;
const tileBtn = `${tile} transition-[box-shadow,transform] duration-150 ease-out hover:shadow-pop active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`;
const tileLabel = "text-[0.8125rem] text-muted";
const tileValue = "mt-2 text-[2rem] leading-none font-semibold tracking-tight tabular-nums text-ink";
const tileSub = "mt-2 text-sm";

export function StatTiles({ view, onFilter }: { view: DashboardView; onFilter: (f: string) => void }) {
  const s = view.stats;
  const plus = s.headcount - s.yes;
  const collected = useCountUp(s.collected_cents);
  const noReply = view.guests.filter((g) => g.invited_at && g.rsvp === "pending").length;
  const total = s.collected_cents + s.owed_cents;
  const pct = total ? Math.min(100, (s.collected_cents / total) * 100) : 0;
  return (
    <div className="stagger grid grid-cols-3 gap-3 lg:grid-cols-5">
      <div className={`${tile} hero-tile col-span-3 transition-shadow duration-300 lg:col-span-2 ${collected.delta ? "ring-2 ring-ok/30" : ""}`} aria-live="polite">
        <div className="flex w-full items-center gap-2">
          <p className={tileLabel}>Collected</p>
          {collected.delta && (
            <Pill tone="ok" className="motion-safe:animate-[pop-bounce_400ms_ease-out]">
              +{money(collected.delta)}
            </Pill>
          )}
        </div>
        <p className="mt-2 text-[2.75rem] leading-none font-semibold tracking-tight text-ink tabular-nums lg:text-[3.5rem]">{money(collected.shown)}</p>
        <div className="mt-3 w-full">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle" role="progressbar" aria-label="Collected so far" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
            <div className="h-full rounded-full bg-ok transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
          </div>
          <p className={`${tileSub} flex flex-wrap items-center gap-x-2 text-muted`}>
            <span className="tabular-nums">of {money(total)}</span>
            {s.owed_cents ? (
              <span className="inline-flex items-center gap-1 text-warn">
                <Hourglass size={14} strokeWidth={2} aria-hidden />
                {money(s.owed_cents)} owed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-ok">
                <CircleCheck size={14} strokeWidth={2} aria-hidden />
                All paid
              </span>
            )}
          </p>
        </div>
      </div>
      <button className={tileBtn} onClick={() => onFilter("going")}>
        <span className={tileLabel}>Going</span>
        <span className={tileValue}>
          {s.yes}
          {plus > 0 && <span className="ml-1 text-base font-medium text-muted">+{plus}</span>}
        </span>
        <span className={`${tileSub} text-muted`}>{s.headcount} people</span>
      </button>
      <button className={tileBtn} onClick={() => onFilter("noreply")}>
        <span className={tileLabel}>No reply</span>
        <span className={tileValue}>{noReply}</span>
        <span className={`${tileSub} text-muted`}>Tap to see</span>
      </button>
      <button className={tileBtn} onClick={() => onFilter("maybe")}>
        <span className={tileLabel}>Maybe</span>
        <span className={tileValue}>{s.maybe}</span>
        <span className={`${tileSub} text-muted`}>Tap to see</span>
      </button>
    </div>
  );
}

type Kind = "owes" | "cash" | "noreply" | "notinvited" | "refund";
type Row = { g: Guest; icon: string; reason: string; kind: Kind };

const CHIP: Record<Kind, { Icon: LucideIcon; cls: string }> = {
  owes: { Icon: Hourglass, cls: "bg-warn-bg text-warn" },
  cash: { Icon: Banknote, cls: "bg-warn-bg text-warn" },
  noreply: { Icon: CircleHelp, cls: "bg-subtle text-muted" },
  notinvited: { Icon: MailPlus, cls: "bg-subtle text-ink-2" },
  refund: { Icon: Undo2, cls: "bg-danger-bg text-danger" },
};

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

const btnRowOk = btnRow.replace("text-ink", "text-ok").replace("ring-black/10", "ring-ok/40").replace("hover:bg-subtle", "hover:bg-ok-bg");
const ico = { size: 16, strokeWidth: 2, "aria-hidden": true } as const;

export function Attention({ view, onNudge, onCash, onSend, onSeeAll, onAddGuests }: { view: DashboardView; onNudge: (g: Guest) => void; onCash: (g: Guest) => void; onSend: (g: Guest) => void; onSeeAll: () => void; onAddGuests: () => void }) {
  const rows = attentionRows(view.guests);
  return (
    <section aria-labelledby="att-h">
      <h2 id="att-h" className={`${overline} mb-2 px-1`}>
        Needs attention · {rows.length}
      </h2>
      {!view.guests.length ? (
        <Empty
          icon={Users}
          action={
            <button className={btnPrimary} onClick={onAddGuests}>
              <UserPlus size={18} strokeWidth={2} aria-hidden />
              Add guests
            </button>
          }
        >
          No guests yet. Add a few to start sending invites.
        </Empty>
      ) : !rows.length ? (
        <div className={`${card} flex items-center gap-3 px-4 py-3`}>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ok-bg text-ok" aria-hidden>
            <CircleCheck {...ico} />
          </span>
          <p className="text-sm">
            <span className="font-medium text-ok-ink">All sorted.</span> <span className="text-muted">Everyone has replied and paid.</span>
          </p>
        </div>
      ) : (
        <ul className={`${card} card-hi stagger divide-y divide-line-soft overflow-hidden`}>
          {rows.slice(0, 6).map(({ g, reason, kind }) => {
            const { Icon, cls } = CHIP[kind];
            return (
              <li key={`${kind}-${g.guest_id}`} className="flex items-center justify-between gap-3 px-4 py-3 motion-safe:animate-[fade_200ms_ease-out]">
                <div className="flex min-w-0 items-center gap-3">
                  <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full ${cls}`}>
                    <Icon {...ico} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{g.name}</p>
                    <p className="text-sm text-muted">{reason}</p>
                  </div>
                </div>
                {kind === "owes" && (
                  <button className={btnRow} aria-label={`Nudge ${g.name}`} onClick={() => onNudge(g)}>
                    <BellRing {...ico} />
                    Nudge
                  </button>
                )}
                {kind === "cash" && (
                  <button className={btnRowOk} aria-label={`Got ${g.name}'s cash`} onClick={() => onCash(g)}>
                    <Check {...ico} />
                    Got it
                  </button>
                )}
                {kind === "noreply" &&
                  (g.phone ? (
                    <a className={btnRow} href={`tel:${g.phone}`} aria-label={`Call ${g.name}`}>
                      <Phone {...ico} />
                      Call
                    </a>
                  ) : (
                    <button className={btnRow} aria-label={`Nudge ${g.name}`} onClick={() => onNudge(g)}>
                      <BellRing {...ico} />
                      Nudge
                    </button>
                  ))}
                {kind === "notinvited" && (
                  <button className={btnRow} aria-label={`Send ${g.name}'s invite by ${CHANNEL_LABEL[channelFor(g)]}`} onClick={() => onSend(g)}>
                    <Send {...ico} />
                    Send
                  </button>
                )}
              </li>
            );
          })}
          {rows.length > 6 && (
            <li>
              <button className="min-h-11 w-full px-4 text-left text-sm font-semibold text-ink-2 transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary" onClick={onSeeAll}>
                See all {rows.length} →
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
