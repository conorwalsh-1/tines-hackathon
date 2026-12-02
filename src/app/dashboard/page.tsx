"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { EventSummary } from "@/contracts/types";
import { themes } from "@/design/tokens";
import { orgApi } from "@/lib/api";
import { day, money } from "@/lib/format";
import { OrgHeader } from "@/components/org/OrgHeader";
import { CalendarDays, CalendarPlus, Plus } from "lucide-react";
import { btnPrimary, card, Empty, ErrorCard, h1Cls, overline, Pill, type Tone } from "@/components/org/ui";

const STATUS: Record<EventSummary["status"], { label: string; tone: Tone }> = { draft: { label: "Draft", tone: "muted" }, sent: { label: "Sent", tone: "ok" }, closed: { label: "Closed", tone: "muted" } };

export default function Events() {
  const router = useRouter();
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(async () => {
    setErr(false);
    const r = await orgApi("list_events", {});
    if (r.ok) setEvents([...r.data.events].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
    else if (r.status === 401) router.replace("/login");
    else setErr(true);
  }, [router]);
  useEffect(() => void load(), [load]);

  const now = new Date().toISOString();
  const upcoming = events?.filter((e) => e.starts_at >= now) ?? [];
  const past = events?.filter((e) => e.starts_at < now) ?? [];

  return (
    <div className="min-h-dvh text-ink">
      <OrgHeader />
      <main className="mx-auto max-w-3xl px-4 pt-8 pb-16">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className={h1Cls}>Your events</h1>
          <Link href="/events/new" className={btnPrimary}>
            <Plus size={18} aria-hidden />
            New event
          </Link>
        </div>
        {err ? (
          <ErrorCard text="Couldn't load your events." retry={load} />
        ) : !events ? (
          <div className="space-y-3" aria-busy="true">
            <div className="skeleton h-[5.5rem]" />
            <div className="skeleton h-[5.5rem]" />
          </div>
        ) : !events.length ? (
          <Empty
            icon={CalendarPlus}
            action={
              <Link href="/events/new" className={btnPrimary}>
                <Plus size={18} aria-hidden />
                Create an event
              </Link>
            }
          >
            No events yet. Your first invite takes about two minutes.
          </Empty>
        ) : (
          <div className="space-y-3">
            {upcoming.map((e) => <EventCard key={e.event_id} e={e} />)}
            {past.length > 0 && <h2 className={`${overline} pt-6 pb-1`}>Past</h2>}
            {past.map((e) => <EventCard key={e.event_id} e={e} />)}
          </div>
        )}
      </main>
    </div>
  );
}

function EventCard({ e }: { e: EventSummary }) {
  const t = themes[e.theme];
  const s = STATUS[e.status];
  const { yes, collected_cents, owed_cents } = e.stats;
  const total = collected_cents + owed_cents;
  const pct = total ? Math.round((collected_cents / total) * 100) : 0;
  return (
    <Link
      href={`/events/${e.event_id}`}
      className={`${card} group flex items-center gap-4 p-4 transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-px hover:shadow-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl text-xl shadow-card ring-1 ring-black/5" style={{ background: t.colors.primary }} aria-hidden>
        {t.emoji}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink">{e.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={14} aria-hidden />
            {day(e.starts_at)}
          </span>
          <Pill tone={s.tone}>{s.label}</Pill>
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
        <p className="text-sm font-medium text-ink tabular-nums">{yes} going</p>
        {total > 0 ? (
          <>
            <span className="block h-1.5 w-16 overflow-hidden rounded-full bg-subtle sm:w-24" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Collected">
              <span className="block h-full rounded-full bg-ok" style={{ width: `${pct}%` }} />
            </span>
            <p className="text-xs text-muted tabular-nums">
              <span className="font-medium text-ink-2">{money(collected_cents)}</span>
              <span className="hidden sm:inline"> of {money(total)}</span>
            </p>
          </>
        ) : (
          <p className="text-xs text-muted">Free</p>
        )}
      </div>
    </Link>
  );
}
