"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { InviteView } from "@/contracts/types";
import { brand, themes } from "@/design/tokens";
import { guestApi } from "@/lib/api";
import { downloadCalendar, localPath } from "@/lib/download";
import { day, money, when } from "@/lib/format";
import { themeCopy } from "@/design/copy";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { themeVars } from "@/components/invite/theme";
import { Description, EventHeader, Footer, GoingList, PollCard, RsvpButtons } from "@/components/invite/parts";
import { StatusCard } from "@/components/invite/StatusCard";
import { RsvpSheet, type RsvpFields } from "@/components/invite/RsvpSheet";

type Seen = { v: number; venue: string; starts: string };
const seenKey = (t: string) => `rsvpay_seen_${t}`;
function readSeen(t: string): Seen | null {
  try {
    return JSON.parse(localStorage.getItem(seenKey(t)) ?? "null");
  } catch {
    return null;
  }
}
function writeSeen(t: string, s: Seen) {
  try {
    localStorage.setItem(seenKey(t), JSON.stringify(s));
  } catch {}
}

export function InviteClient({ token }: { token: string }) {
  const router = useRouter();
  const toast = useToast();
  const [view, setView] = useState<InviteView | null>(null);
  const [error, setError] = useState<{ status: number; msg: string } | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(false);
  const [sheet, setSheet] = useState<null | { rsvp: "yes" | "maybe"; step: 0 | 1 | 2 }>(null);
  const [editing, setEditing] = useState(false);
  const [confirmNo, setConfirmNo] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const versionRef = useRef<number | null>(null);
  // RsvpSheet stays mounted for its exit animation: `sheet` holds the data, `sheetOpen` drives the Sheet.
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const sheetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const openSheet = (s: { rsvp: "yes" | "maybe"; step: 0 | 1 | 2 }) => {
    clearTimeout(sheetTimer.current);
    setSheet(s);
    setSheetKey((k) => k + 1);
    setSheetOpen(true);
  };
  const closeSheet = () => {
    setSheetOpen(false);
    clearTimeout(sheetTimer.current);
    sheetTimer.current = setTimeout(() => setSheet(null), 220);
  };
  // Returning from checkout with ?just=paid: celebrate once the invite has loaded.
  const justPaid = useRef(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("just") !== "paid") return;
    justPaid.current = true;
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const load = useCallback(
    async (silent = false) => {
      const r = await guestApi("get_invite", { token });
      if (!r.ok) {
        if (!silent) setError({ status: r.status, msg: r.error });
        return;
      }
      const ev = r.data.event;
      const seen = readSeen(token);
      if (!seen) writeSeen(token, { v: ev.version, venue: ev.venue_name, starts: ev.starts_at });
      else if (ev.version > seen.v) {
        const what = ev.venue_name !== seen.venue ? `the venue is now ${ev.venue_name}` : ev.starts_at !== seen.starts ? `new time, ${when(ev.starts_at, ev.ends_at)}` : "the details have been updated";
        setBanner(themeCopy[ev.theme].updatedBanner(what));
      }
      if (versionRef.current !== null && ev.version > versionRef.current) {
        setHighlight(true);
        setTimeout(() => setHighlight(false), 1200);
      }
      versionRef.current = ev.version;
      setError(null);
      setView(r.data);
      if (justPaid.current) {
        justPaid.current = false;
        setJustSaved(true);
        toast(themeCopy[ev.theme].paidHeadline);
      }
    },
    [token, toast],
  );

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 30_000);
    return () => clearInterval(t);
  }, [load]);

  const dismissBanner = () => {
    if (view) writeSeen(token, { v: view.event.version, venue: view.event.venue_name, starts: view.event.starts_at });
    setBanner(null);
  };

  const submit = async (f: RsvpFields) => {
    const r = await guestApi("submit_rsvp", { token, ...f });
    if (!r.ok) {
      toast("Didn't save. Try again", { tone: "error" });
      return false;
    }
    setView((v) => (v ? { ...v, guest: r.data.guest } : v));
    load(true);
    return true;
  };

  const pay = async (coverIds: string[]) => {
    const r = await guestApi("start_payment", { token, cover_guest_ids: coverIds });
    if (!r.ok) {
      toast(r.status === 409 ? "Already paid ✓" : "Couldn't open checkout. Try again", { tone: r.status === 409 ? "ok" : "error" });
      if (r.status === 409) load(true);
      return;
    }
    try {
      sessionStorage.setItem(`pay_${r.data.payment_session_id}`, JSON.stringify(r.data));
    } catch {}
    router.push(localPath(r.data.pay_url));
  };

  const calendar = async () => {
    if (!(await downloadCalendar(token))) toast("Couldn't get the calendar file. Try again", { tone: "error" });
  };

  const sayNo = async () => {
    if (!view) return;
    const g = view.guest;
    setConfirmNo(false);
    const ok = await submit({ rsvp: "no", plus_one: false, plus_one_name: null, dietary: g.dietary, answers: g.answers, preferred_channel: g.preferred_channel, channel_consent: g.channel_consent, payment_method: "none" });
    if (ok) {
      setEditing(false);
      toast(themeCopy[view.event.theme].confirmLine.no(view.organiser_name));
    }
  };

  const pick = (r: "yes" | "maybe" | "no") => {
    if (!view) return;
    if (r === "no") {
      const paid = view.guest.payment_status === "paid_online" || view.guest.payment_status === "paid_cash";
      return paid ? setConfirmNo(true) : sayNo();
    }
    openSheet({ rsvp: r, step: 0 });
  };

  const vote = async (pollId: string, optionId: string) => {
    if (!view) return;
    const poll = view.polls.find((p) => p.poll_id === pollId)!;
    const mine = new Set(poll.my_votes ?? []);
    const on = !mine.has(optionId);
    if (on) mine.add(optionId);
    else mine.delete(optionId);
    const optimistic = { ...poll, my_votes: [...mine], counts: { ...poll.counts, [optionId]: (poll.counts[optionId] ?? 0) + (on ? 1 : -1) } };
    setView({ ...view, polls: view.polls.map((p) => (p.poll_id === pollId ? optimistic : p)) });
    const r = await guestApi("cast_vote", { token, poll_id: pollId, option_ids: [...mine] });
    setView((v) => (v ? { ...v, polls: v.polls.map((p) => (p.poll_id === pollId ? (r.ok ? r.data.poll : poll) : p)) } : v));
    if (!r.ok) toast("Vote didn't save. Try again", { tone: "error" });
  };

  if (error?.status === 410)
    return (
      <Centered>
        <p className="text-4xl" aria-hidden>
          🗓
        </p>
        <h1 className="mt-3 text-xl font-semibold">This event has been cancelled</h1>
        <p className="mt-1 text-gray-600">{error.msg || "Ask the organiser if you have any questions."}</p>
        <Link href="/" className="mt-4 inline-block min-h-11 py-3 font-semibold text-gray-900 underline">
          What is {brand.name}?
        </Link>
      </Centered>
    );

  if (error) {
    return error.status === 404 ? (
      <Centered>
        <p className="text-4xl" aria-hidden>
          🔗
        </p>
        <h1 className="mt-3 text-xl font-semibold">This invite link doesn&apos;t work</h1>
        <p className="mt-1 text-gray-600">Ask the organiser to send it again.</p>
        <Link href="/" className="mt-4 inline-block min-h-11 py-3 font-semibold text-gray-900 underline">
          What is {brand.name}?
        </Link>
      </Centered>
    ) : (
      <Centered>
        <h1 className="text-xl font-semibold">We couldn&apos;t load your invite.</h1>
        <button className="mt-4 min-h-12 rounded-xl bg-gray-900 px-6 font-semibold text-white" onClick={() => { setError(null); load(); }}>
          Try again
        </button>
      </Centered>
    );
  }

  if (!view) return <InviteSkeleton />;

  const { event, guest } = view;
  const responded = guest.rsvp !== "pending" && !editing;
  const closed = new Date(event.rsvp_deadline).getTime() < Date.now();
  const full = event.capacity != null && view.going != null && view.going.length >= event.capacity && guest.rsvp !== "yes";

  return (
    <div style={themeVars(event.theme)} className="themed theme-wash min-h-dvh">
      <main className="mx-auto max-w-lg space-y-5 px-3 pt-3 pb-4 sm:pt-6">
        {banner && (
          <div role="status" className="flex items-center justify-between gap-3 rounded-2xl px-5 py-3 font-medium shadow-sm" style={{ background: event.theme === "black_tie" ? "var(--t-surface)" : "var(--t-secondary)", color: event.theme === "black_tie" ? "var(--t-text)" : (themes[event.theme].onSecondary ?? "var(--t-text)") }}>
            <span>
              <span aria-hidden>🔔 </span>
              {banner}
            </span>
            <button className="min-h-11 min-w-11 text-lg" aria-label="Dismiss" onClick={dismissBanner}>
              ✕
            </button>
          </div>
        )}
        <section className="paper group-panel flush" aria-label="Event details">
          <EventHeader event={event} organiser={view.organiser_name} highlight={highlight} />
          <div className="mt-5">
            <Description text={event.description} />
          </div>
        </section>
        {responded ? (
          <StatusCard
            view={view}
            animate={justSaved}
            onPay={() => (view.group.some((m) => m.guest_id !== guest.guest_id && m.payment_status === "unpaid") ? openSheet({ rsvp: "yes", step: 2 }) : pay([guest.guest_id]))}
            onCash={() => submit({ rsvp: "yes", plus_one: guest.plus_one, plus_one_name: guest.plus_one_name, dietary: guest.dietary, answers: guest.answers, preferred_channel: guest.preferred_channel, channel_consent: guest.channel_consent, payment_method: "cash" }).then((ok) => ok && toast(`✓ ${themeCopy[event.theme].cashLine(money(guest.amount_due_cents), view.organiser_name)}`))}
            onYes={() => openSheet({ rsvp: "yes", step: 0 })}
            onChange={() => setEditing(true)}
            onCalendar={calendar}
          />
        ) : (
          <section className="paper group-panel flush-x">
            <RsvpButtons event={event} guest={guest} onPick={pick} full={full} disabledReason={closed ? `RSVPs closed on ${day(event.rsvp_deadline)}. Message ${view.organiser_name} to change your reply.` : undefined} />
          </section>
        )}
        {(view.polls.length > 0 || view.going) && (
          <section className="paper group-panel flush-x space-y-5" aria-label="The group">
            {view.polls.map((p) => (
              <PollCard key={p.poll_id} poll={p} hint={themeCopy[event.theme].pollHint} onToggle={(o) => vote(p.poll_id, o)} />
            ))}
            <GoingList going={view.going} theme={event.theme} />
          </section>
        )}
        <Footer />
      </main>

      {sheet && (
        <RsvpSheet
          key={sheetKey}
          open={sheetOpen}
          view={view}
          rsvp={sheet.rsvp}
          startStep={sheet.step}
          onClose={() => {
            closeSheet();
            setEditing(false);
          }}
          submit={submit}
          pay={pay}
          onDone={() => {
            closeSheet();
            setEditing(false);
            setJustSaved(true);
            toast(themeCopy[view.event.theme].confirmLine[sheet.rsvp]);
            setTimeout(() => document.getElementById("status-h")?.focus(), 50);
          }}
        />
      )}

      <Sheet open={confirmNo} onClose={() => setConfirmNo(false)} labelledBy="no-h" className="themed">
        <h2 id="no-h" className="text-xl font-semibold">
          Change to not going?
        </h2>
        <p className="t-muted mt-2">You&apos;ve already paid. {view.organiser_name} will sort out a refund with you.</p>
        <div className="mt-5 flex flex-col gap-2">
          <button className="t-btn min-h-12 font-semibold" onClick={sayNo}>
            Yes, I can&apos;t make it
          </button>
          <button className="t-btn-2 min-h-12 font-medium" onClick={() => setConfirmNo(false)}>
            Cancel
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="grid min-h-dvh place-items-center bg-[#F7F7F8] p-6 text-center text-gray-900"><div>{children}</div></main>;
}

function InviteSkeleton() {
  return (
    <main className="mx-auto min-h-dvh max-w-lg space-y-4 bg-[#F7F7F8] p-5" aria-busy="true" aria-label="Loading invite">
      <div className="skeleton h-[130px] w-full" />
      <div className="skeleton h-4 w-32" />
      <div className="skeleton h-9 w-3/4" />
      <div className="skeleton h-4 w-1/2" />
      <div className="skeleton h-4 w-2/3" />
      <div className="skeleton h-14 w-full" />
      <div className="grid grid-cols-2 gap-3">
        <div className="skeleton h-12" />
        <div className="skeleton h-12" />
      </div>
    </main>
  );
}
