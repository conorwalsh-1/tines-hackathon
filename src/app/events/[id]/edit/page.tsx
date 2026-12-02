"use client";
import { useRouter } from "next/navigation";
import { useParams } from "@/lib/params";
import { useCallback, useEffect, useState } from "react";
import type { Event } from "@/contracts/types";
import { orgApi } from "@/lib/api";
import { OrgHeader } from "@/components/org/OrgHeader";
import { EventWizard } from "@/components/org/EventWizard";
import { ErrorCard } from "@/components/org/ui";

export default function EditEvent() {
  const { id } = useParams<{ id: string }>();
  // During client navigation the URL can lag one render behind; re-render until the id appears.
  const [, bump] = useState(0);
  useEffect(() => {
    if (id) return;
    const t = setTimeout(() => bump((n) => n + 1), 30);
    return () => clearTimeout(t);
  });
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(async () => {
    setErr(false);
    if (!id) return; // URL not updated yet during client navigation
    const r = await orgApi("get_dashboard", { event_id: id });
    if (r.ok) setEvent(r.data.event);
    else if (r.status === 401) router.replace("/login");
    else setErr(true);
  }, [id, router]);
  useEffect(() => void load(), [load]);
  return (
    <div className="min-h-dvh text-ink">
      <OrgHeader wide back={{ href: `/events/${id}`, label: "Dashboard" }} />
      {err ? (
        <main className="mx-auto max-w-5xl p-4"><ErrorCard text="Couldn't load this event." retry={load} /></main>
      ) : !event ? (
        <main className="mx-auto max-w-5xl space-y-3 p-4" aria-busy="true"><div className="max-w-[440px] space-y-3">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-12" />)}</div></main>
      ) : (
        <EventWizard existing={event} />
      )}
    </div>
  );
}
