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
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(async () => {
    setErr(false);
    const r = await orgApi("get_dashboard", { event_id: id });
    if (r.ok) setEvent(r.data.event);
    else if (r.status === 401) router.replace("/login");
    else setErr(true);
  }, [id, router]);
  useEffect(() => void load(), [load]);
  return (
    <div className="min-h-dvh text-[#111827]">
      <OrgHeader back={{ href: `/events/${id}`, label: "Dashboard" }} />
      {err ? (
        <main className="mx-auto max-w-3xl p-4"><ErrorCard text="Couldn't load this event." retry={load} /></main>
      ) : !event ? (
        <main className="mx-auto max-w-md space-y-3 p-4" aria-busy="true">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-12" />)}</main>
      ) : (
        <EventWizard existing={event} />
      )}
    </div>
  );
}
