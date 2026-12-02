"use client";
import { useCallback, useEffect, useState } from "react";
import type { Message, Poll, VenueSuggestion } from "@/contracts/types";
import { appUi } from "@/design/tokens";
import { orgApi } from "@/lib/api";
import { day, time } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { CalendarDays, Check, CircleX, Inbox, MapPin, Plus, Undo2, Vote } from "lucide-react";
import { btnPrimary, btnSecondary, card, CHANNEL_LABEL, ChannelIcon, ConfirmSheet, Empty, ErrorCard, inputCls, Label, Pill, SkeletonRows } from "./ui";

const TYPE_LABEL: Record<Message["type"], string> = {
  invite: "Invite", rsvp_confirm: "RSVP confirmation", payment_receipt: "Receipt", rsvp_nudge: "RSVP nudge", payment_nudge: "Payment nudge", event_reminder: "Reminder",
  event_update: "Event update", poll_open: "Poll", poll_result: "Poll result", chase: "Chase", organiser_digest: "Digest", magic_link: "Login link",
};

const segCls = (on: boolean) =>
  `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${on ? "bg-white text-ink shadow-card" : "text-muted-strong hover:text-ink"}`;

export function OutboxTab({ eventId, refreshKey }: { eventId: string; refreshKey: number }) {
  const [msgs, setMsgs] = useState<Message[] | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(async () => {
    const r = await orgApi("get_outbox", { event_id: eventId });
    if (r.ok) {
      setErr(false);
      setMsgs([...r.data.messages].sort((a, b) => b.created_at.localeCompare(a.created_at)));
    } else setErr(true);
  }, [eventId]);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load, refreshKey]);

  if (err && !msgs) return <ErrorCard text="Couldn't load the outbox." retry={load} />;
  if (!msgs) return <SkeletonRows />;
  if (!msgs.length) return <Empty icon={Inbox}>Nothing sent yet. Invites, reminders and receipts will show up here.</Empty>;
  return (
    <ul className="space-y-3">
      {msgs.map((m) => {
        const meta = (
          <p className="mt-2 text-xs text-muted">
            {TYPE_LABEL[m.type]} · to {m.guest_name ?? m.guest_id} · <span className="tabular-nums">{day(m.created_at)} {time(m.created_at)}</span>
          </p>
        );
        const fallback = m.fallback_of && (
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-warn">
            <Undo2 size={12} strokeWidth={2.25} aria-hidden />
            Sent by email instead
          </p>
        );
        if (m.channel === "email")
          return (
            <li key={m.message_id} className={`${card} flex gap-3 p-4`}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-subtle" title={CHANNEL_LABEL.email}>
                <ChannelIcon channel="email" />
                <span className="sr-only">{CHANNEL_LABEL.email}</span>
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate font-medium text-ink">{m.subject ?? TYPE_LABEL[m.type]}</p>
                  {m.status === "failed" ? (
                    <Pill tone="danger"><CircleX size={12} strokeWidth={2.25} aria-hidden />Failed</Pill>
                  ) : m.status === "simulated" ? (
                    <Pill tone="warn">Simulated</Pill>
                  ) : (
                    <Pill tone="ok"><Check size={12} strokeWidth={2.5} aria-hidden />Sent</Pill>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-sm whitespace-pre-line text-ink-2">{m.body}</p>
                {meta}
                {fallback}
              </div>
            </li>
          );
        const b = appUi.bubbles[m.channel];
        return (
          <li key={m.message_id} className={`${card} p-4`}>
            <div className="flex items-center justify-between gap-2">
              <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink">
                <ChannelIcon channel={m.channel} />
                <span className="truncate">{CHANNEL_LABEL[m.channel]} · {m.guest_name}</span>
              </p>
              <Pill tone="warn">Simulated</Pill>
            </div>
            <div className="mx-auto mt-3 max-w-xs rounded-[28px] border-[6px] border-ink bg-canvas px-3 pt-4 pb-5">
              <div className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
              <p className="max-w-[85%] rounded-2xl rounded-bl-sm px-3 py-2 text-sm whitespace-pre-line shadow-card" style={{ background: b.bg, color: b.text }}>
                {m.body}
              </p>
            </div>
            {meta}
            {fallback}
          </li>
        );
      })}
    </ul>
  );
}

export function PollsTab({ eventId, polls, suggestions, onChanged }: { eventId: string; polls: Poll[]; suggestions: VenueSuggestion[] | null; onChanged: () => void }) {
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState<Poll | null>(null);
  const [tie, setTie] = useState<{ poll: Poll; ids: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  async function close(poll: Poll, winner?: string) {
    setBusy(true);
    const r = await orgApi("close_poll", { poll_id: poll.poll_id, ...(winner ? { winner_option_id: winner } : {}) });
    setBusy(false);
    setClosing(null);
    if (!r.ok) return toast("Didn't close. Try again", { tone: "error" });
    if (r.data.tie) return setTie({ poll, ids: r.data.tie });
    setTie(null);
    toast("✓ Poll closed · guests told");
    onChanged();
  }

  const leader = (p: Poll) => {
    const best = [...p.options].sort((a, b) => (p.counts[b.option_id] ?? 0) - (p.counts[a.option_id] ?? 0))[0];
    return best ? `${best.label} is winning (${p.counts[best.option_id] ?? 0} votes).` : "";
  };

  return (
    <div className="space-y-3">
      <button className={`${btnPrimary} w-full`} onClick={() => setCreating(true)}>
        <Vote size={18} strokeWidth={2} aria-hidden />
        New poll
      </button>
      {!polls.length && <Empty icon={Vote}>No polls. Let guests vote on the date or the venue.</Empty>}
      {polls.map((p) => {
        const max = Math.max(1, ...Object.values(p.counts));
        const total = Object.values(p.counts).reduce((a, n) => a + n, 0);
        const winner = p.options.find((o) => o.option_id === p.winner_option_id);
        return (
          <section key={p.poll_id} className={`${card} p-4`}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold text-ink">{p.question}</h3>
              {p.status === "open" ? <Pill tone="ok">Open</Pill> : <Pill>Closed</Pill>}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              <span className="tabular-nums">{total}</span> vote{total === 1 ? "" : "s"}
              {p.status === "open" ? (p.closes_at ? ` · closes ${day(p.closes_at)}` : "") : ` · ${winner?.label ?? "—"} won`}
            </p>
            <ul className="mt-4 space-y-3">
              {p.options.map((o) => {
                const n = p.counts[o.option_id] ?? 0;
                const won = o.option_id === p.winner_option_id;
                return (
                  <li key={o.option_id}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className={`inline-flex min-w-0 items-center gap-1.5 ${won ? "font-semibold text-ink" : "text-ink-2"}`}>
                        {won && (
                          <>
                            <Check size={14} strokeWidth={2.5} className="shrink-0 text-ok" aria-hidden />
                            <span className="sr-only">Winner:</span>
                          </>
                        )}
                        <span className="truncate">{o.label}</span>
                      </span>
                      <span className={`tabular-nums ${won ? "font-semibold text-ink" : "text-muted"}`}>{n}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-subtle" aria-hidden>
                      <div className={`h-2 rounded-full transition-[width] duration-500 ease-out ${won || p.status === "open" ? "bg-primary" : "bg-line-strong"}`} style={{ width: `${(n / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
            {p.status === "open" && <button className={`${btnSecondary} mt-4 w-full`} onClick={() => setClosing(p)}>Close poll</button>}
          </section>
        );
      })}

      <ConfirmSheet
        open={!!closing}
        onClose={() => setClosing(null)}
        busy={busy}
        title="Close this poll?"
        body={closing && `${leader(closing)} The event ${closing.type === "date" ? "date" : "venue"} will change and guests will be told.`}
        confirm="Close poll"
        onConfirm={() => closing && close(closing)}
      />
      <Sheet open={!!tie} onClose={() => setTie(null)} labelledBy="tie-h" className="bg-white text-ink">
        <h2 id="tie-h" className="text-xl font-semibold tracking-tight text-ink">It&apos;s a tie</h2>
        <p className="mt-1 text-ink-2">Pick the winner:</p>
        <div className="mt-4 flex flex-col gap-2">
          {tie?.poll.options.filter((o) => tie.ids.includes(o.option_id)).map((o) => (
            <button key={o.option_id} className={btnPrimary} disabled={busy} onClick={() => close(tie.poll, o.option_id)}>{o.label}</button>
          ))}
        </div>
      </Sheet>
      <NewPollSheet open={creating} onClose={() => setCreating(false)} eventId={eventId} suggestions={suggestions} onDone={() => { setCreating(false); onChanged(); }} />
    </div>
  );
}

function NewPollSheet({ open, onClose, eventId, suggestions, onDone }: { open: boolean; onClose: () => void; eventId: string; suggestions: VenueSuggestion[] | null; onDone: () => void }) {
  const toast = useToast();
  const [type, setType] = useState<"date" | "venue">(suggestions?.length ? "venue" : "date");
  const [question, setQuestion] = useState("");
  const [dates, setDates] = useState<string[]>(["", ""]);
  const [venues, setVenues] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open && suggestions?.length) {
      setType("venue");
      setVenues(suggestions.slice(0, 3).map((s) => s.suggestion_id));
    }
  }, [open, suggestions]);

  async function create() {
    const options =
      type === "date"
        ? dates.filter(Boolean).map((d) => { const iso = new Date(d).toISOString().replace(".000", ""); return { label: `${day(iso)} ${time(iso)}`, value: iso }; })
        : (suggestions ?? []).filter((s) => venues.includes(s.suggestion_id)).map((s) => ({ label: s.name, value: s.suggestion_id }));
    if (options.length < 2) return toast("Add at least two options", { tone: "error" });
    setBusy(true);
    const r = await orgApi("create_poll", { event_id: eventId, type, question: question || (type === "date" ? "Which night works best?" : "Where should we go?"), options, closes_at: null });
    setBusy(false);
    if (!r.ok) return toast("Didn't save. Try again", { tone: "error" });
    toast("✓ Poll created");
    onDone();
  }

  return (
    <Sheet open={open} onClose={onClose} labelledBy="np-h" className="bg-white text-ink">
      <h2 id="np-h" className="text-xl font-semibold tracking-tight text-ink">New poll</h2>
      <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
        {(["date", "venue"] as const).map((t) => (
          <button key={t} aria-pressed={type === t} onClick={() => setType(t)} className={segCls(type === t)}>
            {t === "date" ? <CalendarDays size={16} strokeWidth={2} aria-hidden /> : <MapPin size={16} strokeWidth={2} aria-hidden />}
            {t === "date" ? "Date" : "Venue"}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        <Label text="Question"><input className={inputCls} value={question} placeholder={type === "date" ? "Which night works best?" : "Where should we go?"} onChange={(e) => setQuestion(e.target.value)} /></Label>
        {type === "date" ? (
          <>
            {dates.map((d, i) => (
              <Label key={i} text={`Option ${i + 1}`}><input type="datetime-local" className={inputCls} value={d} onChange={(e) => setDates(dates.map((x, j) => (j === i ? e.target.value : x)))} /></Label>
            ))}
            <button className={btnSecondary} onClick={() => setDates([...dates, ""])}>
              <Plus size={18} strokeWidth={2} aria-hidden />
              Add option
            </button>
          </>
        ) : !suggestions?.length ? (
          <Empty icon={MapPin}>Run the venue finder first, then pick venues to vote on.</Empty>
        ) : (
          <div className="divide-y divide-line-soft rounded-control ring-1 ring-line">
            {suggestions.map((s) => (
              <label key={s.suggestion_id} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 transition-colors hover:bg-subtle">
                <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={venues.includes(s.suggestion_id)} onChange={(e) => setVenues(e.target.checked ? [...venues, s.suggestion_id] : venues.filter((v) => v !== s.suggestion_id))} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{s.name}</span>
              </label>
            ))}
          </div>
        )}
        <button className={`${btnPrimary} w-full`} onClick={create} disabled={busy}>{busy ? "Creating…" : "Create poll"}</button>
      </div>
    </Sheet>
  );
}
