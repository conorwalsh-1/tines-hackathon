"use client";
import { useRouter } from "next/navigation";
import { useParams } from "@/lib/params";
import { useCallback, useEffect, useState } from "react";
import type { DashboardView } from "@/contracts/types";
import { Trash2 } from "lucide-react";
import { DeleteEventSheet } from "@/components/org/DeleteEventSheet";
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
  const [view, setView] = useState<DashboardView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const event = view?.event ?? null;
  const [err, setErr] = useState(false);
  const load = useCallback(async () => {
    setErr(false);
    if (!id) return; // URL not updated yet during client navigation
    const r = await orgApi("get_dashboard", { event_id: id });
    if (r.ok) setView(r.data);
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
        <>
          <EventWizard existing={event} />
          <div className="mx-auto max-w-5xl px-4 pb-28">
            <button className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-danger hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger" onClick={() => setDeleting(true)}>
              <Trash2 size={16} strokeWidth={2} aria-hidden />
              Delete event
            </button>
          </div>
          {view && <DeleteEventSheet open={deleting} onClose={() => setDeleting(false)} event={view.event} guests={view.guests} />}
        </>
      )}
    </div>
  );
}
