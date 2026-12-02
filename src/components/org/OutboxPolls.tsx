"use client";
import { useCallback, useEffect, useState } from "react";
import type { Message, Poll, VenueSuggestion } from "@/contracts/types";
import { appUi } from "@/design/tokens";
import { orgApi } from "@/lib/api";
import { day, time } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { btnPrimary, btnSecondary, card, CHANNEL_LABEL, ConfirmSheet, Empty, ErrorCard, inputCls, Label, SkeletonRows } from "./ui";

const TYPE_LABEL: Record<Message["type"], string> = {
  invite: "Invite", rsvp_confirm: "RSVP confirmation", payment_receipt: "Receipt", rsvp_nudge: "RSVP nudge", payment_nudge: "Payment nudge", event_reminder: "Reminder",
  event_update: "Event update", poll_open: "Poll", poll_result: "Poll result", chase: "Chase", organiser_digest: "Digest", magic_link: "Login link",
};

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
  if (!msgs.length) return <Empty>Nothing sent yet.</Empty>;
  return (
    <ul className="space-y-3">
      {msgs.map((m) => {
        const meta = (
          <p className="text-xs text-[#6B7280]">
            {TYPE_LABEL[m.type]} · to {m.guest_name ?? m.guest_id} · {day(m.created_at)} {time(m.created_at)}
          </p>
        );
        const fallback = m.fallback_of && <p className="text-xs font-medium text-[#B45309]">↩ Sent by email instead</p>;
        if (m.channel === "email")
          return (
            <li key={m.message_id} className={`${card} p-4`}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">
                  <span aria-hidden>✉ </span>
                  {m.subject ?? TYPE_LABEL[m.type]}
                </p>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${m.status === "failed" ? "bg-[#FEF2F2] text-[#B91C1C]" : m.status === "simulated" ? "bg-[#FFFBEB] text-[#92400E]" : "bg-[#F0FDF4] text-[#15803D]"}`}>
                  {m.status === "failed" ? "✕ Failed" : m.status === "simulated" ? "Simulated" : "✓ Sent"}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-sm whitespace-pre-line text-[#374151]">{m.body}</p>
              {meta}
              {fallback}
            </li>
          );
        const b = appUi.bubbles[m.channel];
        return (
          <li key={m.message_id} className={`${card} p-4`}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                <span aria-hidden>{m.channel === "whatsapp" ? "🟢" : "💬"} </span>
                {CHANNEL_LABEL[m.channel]} · {m.guest_name}
              </p>
              <span className="rounded-full bg-[#FFFBEB] px-2 py-0.5 text-xs font-semibold text-[#92400E]">Simulated</span>
            </div>
            <div className="mx-auto mt-2 max-w-xs rounded-[28px] border-4 border-[#111827] bg-[#F9FAFB] p-3">
              <p className="max-w-[85%] rounded-2xl rounded-bl-sm px-3 py-2 text-sm whitespace-pre-line" style={{ background: b.bg, color: b.text }}>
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
      <button className={`${btnPrimary} w-full`} onClick={() => setCreating(true)}>+ New poll</button>
      {!polls.length && <Empty>No polls. Let guests vote on the date or the venue.</Empty>}
      {polls.map((p) => {
        const max = Math.max(1, ...Object.values(p.counts));
        const winner = p.options.find((o) => o.option_id === p.winner_option_id);
        return (
          <section key={p.poll_id} className={`${card} p-4`}>
            <h3 className="font-semibold">{p.question}</h3>
            <p className="text-sm text-[#6B7280]">{p.status === "open" ? `Open${p.closes_at ? ` · closes ${day(p.closes_at)}` : ""}` : `Closed · ${winner?.label ?? "—"} won`}</p>
            <ul className="mt-3 space-y-2">
              {p.options.map((o) => {
                const n = p.counts[o.option_id] ?? 0;
                return (
                  <li key={o.option_id}>
                    <div className="flex justify-between text-sm">
                      <span>{o.option_id === p.winner_option_id && "✓ "}{o.label}</span>
                      <span className="tabular-nums">{n}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-[#F3F4F6]">
                      <div className="h-2 rounded-full bg-[#1F2937]" style={{ width: `${(n / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
            {p.status === "open" && <button className={`${btnSecondary} mt-3 w-full`} onClick={() => setClosing(p)}>Close poll</button>}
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
      <Sheet open={!!tie} onClose={() => setTie(null)} labelledBy="tie-h" className="bg-white text-[#111827]">
        <h2 id="tie-h" className="text-xl font-semibold">It&apos;s a tie</h2>
        <p className="mt-1 text-[#374151]">Pick the winner:</p>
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
    <Sheet open={open} onClose={onClose} labelledBy="np-h" className="bg-white text-[#111827]">
      <h2 id="np-h" className="text-xl font-semibold">New poll</h2>
      <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-[#F3F4F6] p-1">
        {(["date", "venue"] as const).map((t) => (
          <button key={t} aria-pressed={type === t} onClick={() => setType(t)} className={`min-h-10 rounded-lg text-sm font-medium ${type === t ? "bg-white shadow-sm" : ""}`}>{t === "date" ? "Date" : "Venue"}</button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        <Label text="Question"><input className={inputCls} value={question} placeholder={type === "date" ? "Which night works best?" : "Where should we go?"} onChange={(e) => setQuestion(e.target.value)} /></Label>
        {type === "date" ? (
          <>
            {dates.map((d, i) => (
              <Label key={i} text={`Option ${i + 1}`}><input type="datetime-local" className={inputCls} value={d} onChange={(e) => setDates(dates.map((x, j) => (j === i ? e.target.value : x)))} /></Label>
            ))}
            <button className={btnSecondary} onClick={() => setDates([...dates, ""])}>+ Add option</button>
          </>
        ) : !suggestions?.length ? (
          <Empty>Run the venue finder first, then pick venues to vote on.</Empty>
        ) : (
          suggestions.map((s) => (
            <label key={s.suggestion_id} className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="h-5 w-5 accent-[#1F2937]" checked={venues.includes(s.suggestion_id)} onChange={(e) => setVenues(e.target.checked ? [...venues, s.suggestion_id] : venues.filter((v) => v !== s.suggestion_id))} />
              {s.name}
            </label>
          ))
        )}
        <button className={`${btnPrimary} w-full`} onClick={create} disabled={busy}>{busy ? "Creating…" : "Create poll"}</button>
      </div>
    </Sheet>
  );
}
