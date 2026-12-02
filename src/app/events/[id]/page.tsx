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
import { btnPrimary, btnSecondary, CHANNEL_LABEL, ConfirmSheet, ErrorCard, h1Cls, Pill } from "@/components/org/ui";
import { BellRing, Pencil, Send, Trash2, UserPlus, WifiOff } from "lucide-react";
import { DeleteEventSheet } from "@/components/org/DeleteEventSheet";

const TABS = ["Overview", "Guests", "Polls", "Venues", "Chase", "Outbox"] as const;
type Tab = (typeof TABS)[number];

export default function EventDashboard() {
  const { id } = useParams<{ id: string }>();
  // During client navigation the URL can lag one render behind; re-render until the id appears.
  const [, bump] = useState(0);
  useEffect(() => {
    if (id) return;
    const t = setTimeout(() => bump((n) => n + 1), 30);
    return () => clearTimeout(t);
  });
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
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return; // URL not updated yet during client navigation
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
  const counts: Partial<Record<Tab, number>> = view
    ? {
        Guests: view.guests.length,
        Polls: view.polls.filter((p) => p.status === "open").length,
        Chase: view.guests.filter((g) => g.rsvp === "yes" && g.payment_status === "unpaid").length,
      }
    : {};
  const goingOrMaybe = view?.guests.filter((g) => g.rsvp === "yes" || g.rsvp === "maybe").length ?? 0;
  const channelSummary = (gs: Guest[]) =>
    Object.entries(gs.reduce<Record<string, number>>((a, g) => ((a[channelFor(g)] = (a[channelFor(g)] ?? 0) + 1), a), {}))
      .map(([c, n]) => `${n} by ${CHANNEL_LABEL[c as keyof typeof CHANNEL_LABEL]}`)
      .join(" · ");

  return (
    <div className="min-h-dvh pb-24 text-ink">
      <div className="h-1" style={{ background: t?.colors.primary ?? "var(--color-primary)" }} />
      <OrgHeader
        back={{ href: "/dashboard", label: "Events" }}
        menu={[
          { label: "Run reminders now", onClick: runReminders },
          { label: "Open a guest's invite", onClick: () => view?.guests[0] && window.open(appHref(`/i/${view.guests[0].token}`), "_blank") },
          ...(view ? [{ label: "Delete event", icon: Trash2, danger: true, onClick: () => setDeleting(true) }] : []),
        ]}
      />
      <main className="mx-auto max-w-3xl space-y-5 p-3 sm:p-4">
        {!view ? (
          <div className="space-y-4" aria-busy="true">
            <div className="skeleton h-7 w-2/3" />
            <div className="grid grid-cols-3 gap-3 lg:grid-cols-5">
              {[0, 1, 2, 3].map((i) => <div key={i} className={`skeleton ${i ? "h-28" : "col-span-3 h-36 lg:col-span-2"}`} />)}
            </div>
            {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)}
          </div>
        ) : (
          <>
            <section className="paper group-panel space-y-5" aria-label="Event summary">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className={h1Cls}>
                  <span aria-hidden>{t?.emoji} </span>
                  {view.event.title}
                </h1>
                <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                  <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: t?.colors.primary ?? "var(--color-primary)" }} />
                  <span className="truncate">
                    {day(view.event.starts_at)} · {view.event.venue_name}
                  </span>
                  {!offline && (
                    <span className="ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ok-bg px-2 py-0.5 text-[0.6875rem] font-semibold tracking-wider text-ok-ink uppercase">
                      <span className="live-dot" aria-hidden />
                      Live
                    </span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {offline && (
                  <Pill tone="warn">
                    <WifiOff size={12} strokeWidth={2} aria-hidden />
                    Offline · retrying
                  </Pill>
                )}
                <Link href={`/events/${view.event.event_id}/edit`} className={btnSecondary}>
                  <Pencil size={16} strokeWidth={2} aria-hidden />
                  Edit
                </Link>
              </div>
            </div>

            <StatTiles view={view} onFilter={(f) => { setFilter(f); setTab("Guests"); }} />
            </section>

            <section className="paper group-panel space-y-4" aria-label="Manage guests">
            <nav aria-label="Dashboard sections">
              <div className="scroll-fade flex gap-5 overflow-x-auto border-b border-line" role="tablist">
                {TABS.map((x) => {
                  const n = counts[x];
                  return (
                    <button
                      key={x}
                      id={`tab-${x}`}
                      role="tab"
                      aria-selected={tab === x}
                      aria-controls="tab-panel"
                      onClick={() => setTab(x)}
                      className={`relative inline-flex h-11 shrink-0 items-center text-sm font-medium text-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-selected:text-ink ${tab === x ? "after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-ink after:content-['']" : ""}`}
                    >
                      {x}
                      {!!n && <span className="ml-1.5 rounded-full bg-subtle px-1.5 text-xs text-muted-strong tabular-nums">{n}</span>}
                    </button>
                  );
                })}
              </div>
            </nav>

            <div key={tab} id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="motion-safe:animate-[fade_150ms_ease-out]">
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
            </div>
            </section>
          </>
        )}
      </main>

      {view && tab !== "Chase" && (
        <div className="glass fixed inset-x-0 bottom-0 z-20 border-t border-line/70 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(17,24,39,.06)] lg:inset-x-auto lg:bottom-4 lg:left-1/2 lg:w-[min(768px,calc(100%-2rem))] lg:-translate-x-1/2 lg:rounded-2xl lg:border lg:border-line lg:pb-0">
          <div className="mx-auto grid max-w-3xl grid-cols-[auto_auto_1fr] gap-2 px-4 py-2.5 lg:px-2.5">
            <button className={btnSecondary} onClick={() => setAdding(true)}>
              <UserPlus size={18} strokeWidth={2} aria-hidden />
              Guests
            </button>
            <button className={btnSecondary} disabled={!notInvited.length} onClick={() => setSendTo(notInvited)}>
              <Send size={18} strokeWidth={2} aria-hidden />
              Send{notInvited.length ? ` (${notInvited.length})` : ""}
            </button>
            <button className={btnPrimary} onClick={() => { setNudge(null); setTab("Chase"); }}>
              <BellRing size={18} strokeWidth={2} aria-hidden />
              Chase
            </button>
          </div>
        </div>
      )}

      {view && <DeleteEventSheet open={deleting} onClose={() => setDeleting(false)} event={view.event} guests={view.guests} />}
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
