"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { EventSummary } from "@/contracts/types";
import { themes } from "@/design/tokens";
import { orgApi } from "@/lib/api";
import { day, money } from "@/lib/format";
import { OrgHeader } from "@/components/org/OrgHeader";
import { btnPrimary, card, Empty, ErrorCard } from "@/components/org/ui";

const STATUS = { draft: "✎ Draft", sent: "✓ Sent", closed: "■ Closed" };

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
    <div className="min-h-dvh text-[#111827]">
      <OrgHeader />
      <main className="mx-auto max-w-3xl space-y-4 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Your events</h1>
          <Link href="/events/new" className={btnPrimary}>
            + New event
          </Link>
        </div>
        {err ? (
          <ErrorCard text="Couldn't load your events." retry={load} />
        ) : !events ? (
          <div className="space-y-3">
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
          </div>
        ) : !events.length ? (
          <Empty>
            No events yet. Your first invite takes about two minutes.{" "}
            <Link className="font-semibold text-[#111827] underline" href="/events/new">
              Create an event
            </Link>
          </Empty>
        ) : (
          <>
            {upcoming.map((e) => <EventCard key={e.event_id} e={e} />)}
            {past.length > 0 && <h2 className="pt-4 text-sm font-semibold text-[#6B7280] uppercase">Past</h2>}
            {past.map((e) => <EventCard key={e.event_id} e={e} />)}
          </>
        )}
      </main>
    </div>
  );
}

function EventCard({ e }: { e: EventSummary }) {
  const t = themes[e.theme];
  return (
    <Link href={`/events/${e.event_id}`} className={`${card} block overflow-hidden hover:shadow-md`}>
      <div className="h-1" style={{ background: t.colors.primary }} />
      <div className="p-4">
        <p className="text-lg font-semibold">
          <span aria-hidden>{t.emoji} </span>
          {e.title}
        </p>
        <p className="text-sm text-[#6B7280]">
          {day(e.starts_at)} · {STATUS[e.status]}
        </p>
        <p className="mt-1 text-sm">
          {e.stats.yes} going · {money(e.stats.collected_cents)} in{e.stats.owed_cents ? ` · ${money(e.stats.owed_cents)} owed` : ""}
        </p>
      </div>
    </Link>
  );
}
