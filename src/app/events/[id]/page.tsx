"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { appHref, useParams } from "@/lib/params";
import { useCallback, useEffect, useState } from "react";
import type { DashboardView, Guest, VenueSuggestion } from "@/contracts/types";
import { themes } from "@/design/tokens";
import { orgApi } from "@/lib/api";
import { day, money } from "@/lib/format";
import { channelFor, firstName } from "@/lib/rules";
import { useClearToast, useToast } from "@/components/ui/Toast";
import { OrgHeader } from "@/components/org/OrgHeader";
import { Attention, StatTiles } from "@/components/org/Overview";
import { AddGuestsSheet, GuestsTab } from "@/components/org/GuestsTab";
import { ChaseTab } from "@/components/org/ChaseTab";
import { VenuesTab } from "@/components/org/VenuesTab";
import { OutboxTab, PollsTab } from "@/components/org/OutboxPolls";
import { CHANNEL_LABEL, ConfirmSheet, ErrorCard } from "@/components/org/ui";

const TABS = ["Overview", "Guests", "Polls", "Venues", "Chase", "Outbox"] as const;
type Tab = (typeof TABS)[number];

export default function EventDashboard() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const clearToast = useClearToast();
  const [view, setView] = useState<DashboardView | null>(null);
  const [err, setErr] = useState(false);
  const [offline, setOffline] = useState(false);
  const [tab, setTabRaw] = useState<Tab>("Overview");
  const setTab = (t: Tab) => {
    clearToast();
    setTabRaw(t);
    requestAnimationFrame(() => document.getElementById(`tab-${t}`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }));
  };
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const [sendTo, setSendTo] = useState<Guest[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<VenueSuggestion[] | null>(null);
  const [outboxKey, setOutboxKey] = useState(0);

  const load = useCallback(async () => {
    const r = await orgApi("get_dashboard", { event_id: id });
    if (r.ok) {
      setView(r.data);
      setErr(false);
      setOffline(false);
    } else if (r.status === 401) router.replace("/login");
    else setView((v) => (v ? (setOffline(true), v) : (setErr(true), v)));
  }, [id, router]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const patchGuest = (g: Guest) => setView((v) => (v ? { ...v, guests: v.guests.map((x) => (x.guest_id === g.guest_id ? g : x)) } : v));

  async function markCash(g: Guest, paid = true) {
    const r = await orgApi("mark_cash_paid", { guest_id: g.guest_id, paid });
    if (!r.ok) return toast("Didn't save. Try again", { tone: "error", action: { label: "Retry", onClick: () => markCash(g, paid) } });
    patchGuest(r.data.guest);
    load();
    if (paid) toast(`✓ ${firstName(g.name)} marked paid · ${money(g.amount_due_cents)}`, { action: { label: "Undo", onClick: () => markCash(g, false) } });
  }

  async function sendInvites() {
    if (!sendTo || !view) return;
    setBusy(true);
    const r = await orgApi("send_invites", { event_id: view.event.event_id, guest_ids: sendTo.map((g) => g.guest_id) });
    setBusy(false);
    setSendTo(null);
    if (!r.ok) return toast("Didn't send. Try again", { tone: "error" });
    toast(`✓ Invites sent to ${r.data.queued} guest${r.data.queued === 1 ? "" : "s"}`);
    setOutboxKey((k) => k + 1);
    load();
  }

  async function runReminders() {
    const r = await orgApi("run_scheduler_now", {});
    if (!r.ok) return toast("Couldn't run reminders. Try again", { tone: "error" });
    toast(`✓ Sent ${r.data.nudges} nudges · ${r.data.reminders} reminders · ${r.data.digests} digest`);
    setOutboxKey((k) => k + 1);
    load();
  }

  if (err && !view)
    return (
      <div className="min-h-dvh">
        <OrgHeader back={{ href: "/dashboard", label: "Events" }} />
        <main className="mx-auto max-w-3xl p-4">
          <ErrorCard text="Couldn't load the dashboard." retry={load} />
        </main>
      </div>
    );

  const t = view ? themes[view.event.theme] : null;
  const notInvited = view?.guests.filter((g) => !g.invited_at && g.rsvp === "pending") ?? [];
  const goingOrMaybe = view?.guests.filter((g) => g.rsvp === "yes" || g.rsvp === "maybe").length ?? 0;
  const channelSummary = (gs: Guest[]) =>
    Object.entries(gs.reduce<Record<string, number>>((a, g) => ((a[channelFor(g)] = (a[channelFor(g)] ?? 0) + 1), a), {}))
      .map(([c, n]) => `${n} by ${CHANNEL_LABEL[c as keyof typeof CHANNEL_LABEL]}`)
      .join(" · ");

  return (
    <div className="min-h-dvh pb-24 text-[#111827] lg:text-[18px]">
      <div className="h-1" style={{ background: t?.colors.primary ?? "#1F2937" }} />
      <OrgHeader
        back={{ href: "/dashboard", label: "Events" }}
        menu={[
          { label: "Run reminders now", onClick: runReminders },
          { label: "Open a guest's invite", onClick: () => view?.guests[0] && window.open(appHref(`/i/${view.guests[0].token}`), "_blank") },
        ]}
      />
      <main className="mx-auto max-w-3xl space-y-5 p-4">
        {!view ? (
          <div className="space-y-4" aria-busy="true">
            <div className="skeleton h-7 w-2/3" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28" />)}
            </div>
            {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)}
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold lg:text-2xl">
                  <span aria-hidden>{t?.emoji} </span>
                  {view.event.title}
                </h1>
                <p className="text-sm text-[#6B7280]">
                  {day(view.event.starts_at)} · {view.event.venue_name}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
              {offline && <span className="shrink-0 rounded-full bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#92400E]">Offline · retrying</span>}
              <Link href={`/events/${view.event.event_id}/edit`} className="inline-flex min-h-11 items-center rounded-xl border border-[#E5E7EB] bg-white px-4 font-semibold">Edit</Link>
              </div>
            </div>

            <StatTiles view={view} onFilter={(f) => { setFilter(f); setTab("Guests"); }} />

            <nav className="overflow-x-auto" aria-label="Dashboard sections">
              <div className="flex gap-1 rounded-xl bg-[#EEF0F3] p-1" role="tablist">
                {TABS.map((x) => (
                  <button key={x} id={`tab-${x}`} role="tab" aria-selected={tab === x} onClick={() => setTab(x)} className={`min-h-10 min-w-0 flex-auto rounded-lg px-1.5 text-[13px] font-semibold sm:px-3 lg:text-sm ${tab === x ? "bg-white shadow-sm" : "text-[#4B5563]"}`}>
                    {x}
                  </button>
                ))}
              </div>
            </nav>

            {tab === "Overview" && (
              <Attention
                view={view}
                onNudge={(g) => { setNudge(g.guest_id); setTab("Chase"); }}
                onCash={(g) => markCash(g)}
                onSend={(g) => setSendTo([g])}
                onSeeAll={() => setTab("Guests")}
                onAddGuests={() => setAdding(true)}
              />
            )}
            {tab === "Guests" && <GuestsTab view={view} filter={filter} setFilter={setFilter} onAdd={() => setAdding(true)} onSend={(g) => setSendTo([g])} onCash={(g) => markCash(g)} />}
            {tab === "Polls" && <PollsTab eventId={view.event.event_id} polls={view.polls} suggestions={suggestions} onChanged={load} />}
            {tab === "Venues" && (
              <VenuesTab
                event={view.event}
                headcount={view.stats.headcount}
                goingOrMaybe={goingOrMaybe}
                onChanged={() => { load(); setOutboxKey((k) => k + 1); }}
                onAddToPoll={(s) => { setSuggestions(s); setTab("Polls"); }}
              />
            )}
            {tab === "Chase" && <ChaseTab eventId={view.event.event_id} preselect={nudge} onSent={() => { setOutboxKey((k) => k + 1); load(); }} />}
            {tab === "Outbox" && <OutboxTab eventId={view.event.event_id} refreshKey={outboxKey} />}
          </>
        )}
      </main>

      {view && tab !== "Chase" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5E7EB] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto grid h-16 max-w-3xl grid-cols-3 gap-2 px-4 py-2">
            <button className="rounded-xl border border-[#E5E7EB] font-semibold" onClick={() => setAdding(true)}>+ Guests</button>
            <button className="rounded-xl border border-[#E5E7EB] font-semibold disabled:opacity-40" disabled={!notInvited.length} onClick={() => setSendTo(notInvited)}>
              Send{notInvited.length ? ` (${notInvited.length})` : ""}
            </button>
            <button className="rounded-xl bg-[#1F2937] font-semibold text-white" onClick={() => { setNudge(null); setTab("Chase"); }}>Chase</button>
          </div>
        </div>
      )}

      {view && <AddGuestsSheet open={adding} onClose={() => setAdding(false)} eventId={view.event.event_id} onDone={load} />}
      <ConfirmSheet
        open={!!sendTo}
        onClose={() => setSendTo(null)}
        busy={busy}
        title={sendTo?.length === 1 ? `Send ${firstName(sendTo[0].name)}'s invite?` : `Send invites to ${sendTo?.length} guests?`}
        body={
          sendTo?.length === 1
            ? `By ${CHANNEL_LABEL[channelFor(sendTo[0])]} to ${channelFor(sendTo[0]) === "email" ? sendTo[0].email : sendTo[0].phone}`
            : sendTo && `${channelSummary(sendTo)}. SMS and WhatsApp are simulated in this demo.`
        }
        confirm={sendTo?.length === 1 ? "Send invite" : `Send ${sendTo?.length} invites`}
        onConfirm={sendInvites}
      />
    </div>
  );
}
