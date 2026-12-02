"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CallListEntry, Message } from "@/contracts/types";
import { orgApi, usePoll } from "@/lib/api";
import { money } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import { Check, Phone, PhoneOff, Send, Sparkles } from "lucide-react";
import { Avatar, btnPrimary, btnRow, card, CHANNEL_LABEL, ChannelIcon, ConfirmSheet, Empty, ErrorCard, h2Cls, inputCls, overline, Pill, SkeletonRows, Spinner } from "./ui";

const REASON = (c: CallListEntry) => (c.reason === "no_reply" ? "No reply" : c.reason === "cash_owed" ? `Cash ${money(c.amount_owed_cents)}` : `Owes ${money(c.amount_owed_cents)} online`);

export function ChaseTab({ eventId, preselect, onSent }: { eventId: string; preselect: string | null; onSent: () => void }) {
  const toast = useToast();
  const [batch, setBatch] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [drafts, setDrafts] = useState<Message[]>([]);
  const [calls, setCalls] = useState<CallListEntry[] | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const [err, setErr] = useState(false);

  // Initial read: existing drafts + call list.
  const loadList = useCallback(async () => {
    setErr(false);
    const r = await orgApi("chase_list", { event_id: eventId });
    if (!r.ok) return setErr(true);
    setCalls(r.data.call_list);
    if (r.data.drafts.length) {
      setDrafts(r.data.drafts);
      setChecked(new Set(r.data.drafts.map((d) => d.message_id)));
    }
  }, [eventId]);
  useEffect(() => void loadList(), [loadList]);

  const pollFn = useMemo(() => (batch ? () => orgApi("chase_list", { event_id: eventId, batch_id: batch }) : null), [batch, eventId]);
  const polled = usePoll(pollFn, { until: (d) => d.status === "done" });
  useEffect(() => {
    if (!polled) return;
    if (!polled.ok) {
      setBatch(null);
      setStarted(false);
      toast("Couldn't draft messages. Try again", { tone: "error" });
      return;
    }
    setCalls(polled.data.call_list);
    if (polled.data.status === "done") {
      setBatch(null);
      setStarted(false);
      setDrafts(polled.data.drafts);
      setSent([]);
      const pre = polled.data.drafts.filter((d) => !preselect || d.guest_id === preselect);
      setChecked(new Set((pre.length ? pre : polled.data.drafts).map((d) => d.message_id)));
    }
  }, [polled, preselect, toast]);

  async function draft() {
    setStarted(true);
    const r = await orgApi("chase_drafts", { event_id: eventId });
    if (!r.ok) {
      setStarted(false);
      return toast("Couldn't start drafting. Try again", { tone: "error", action: { label: "Retry", onClick: draft } });
    }
    setBatch(r.data.batch_id);
  }

  const pending = drafts.filter((d) => !sent.includes(d.message_id));
  const chosen = pending.filter((d) => checked.has(d.message_id));
  const byChannel = Object.entries(chosen.reduce<Record<string, number>>((a, d) => ((a[d.channel] = (a[d.channel] ?? 0) + 1), a), {}))
    .map(([c, n]) => `${n} ${CHANNEL_LABEL[c as Message["channel"]]}`)
    .join(" · ");

  async function send() {
    setBusy(true);
    const ids = chosen.map((d) => d.message_id);
    const r = await orgApi("chase_send", { message_ids: ids, edits: Object.fromEntries(Object.entries(edits).filter(([k]) => ids.includes(k))) });
    setBusy(false);
    setConfirm(false);
    if (!r.ok) return toast("Didn't send. Try again", { tone: "error", action: { label: "Retry", onClick: send } });
    setSent((s) => [...s, ...ids]);
    toast(`✓ Sent ${r.data.sent} message${r.data.sent === 1 ? "" : "s"}`);
    onSent();
  }

  const owed = (d: Message) => calls?.find((c) => c.guest_id === d.guest_id && c.reason !== "no_reply")?.amount_owed_cents;

  return (
    <div className="space-y-8 pb-24">
      <section className="space-y-3">
        <h2 className={h2Cls}>Chase money owed</h2>
        <button className={`${btnPrimary} w-full`} onClick={draft} disabled={started} aria-busy={started}>
          {started ? (
            <>
              <Spinner />
              Writing friendly reminders…
            </>
          ) : (
            <>
              <Sparkles size={18} strokeWidth={2} aria-hidden />
              {drafts.length ? "Redraft reminders" : "Draft reminders"}
            </>
          )}
        </button>
        {started ? (
          <div aria-live="polite">
            <span className="sr-only">Writing friendly reminders…</span>
            <SkeletonRows n={3} />
          </div>
        ) : (
          drafts.length > 0 && (
            <>
              <p className={`${overline} flex items-center gap-1.5 pt-2`}>
                <Sparkles size={12} strokeWidth={2.25} aria-hidden />
                Suggested by AI — edit before sending
              </p>
              <ul className="space-y-3">
                {drafts.map((d) => {
                  const done = sent.includes(d.message_id);
                  const body = edits[d.message_id] ?? d.body;
                  const name = d.guest_name ?? d.guest_id;
                  const amt = owed(d);
                  return (
                    <li key={d.message_id} className={`${card} animate-[fade_200ms_ease-out] ${done ? "bg-canvas px-4 py-2 shadow-none" : "p-4"}`}>
                      <label className="flex min-h-11 items-center gap-3">
                        {!done && (
                          <input
                            type="checkbox"
                            className="size-5 shrink-0 accent-primary"
                            checked={checked.has(d.message_id)}
                            onChange={(e) => { const n = new Set(checked); if (e.target.checked) n.add(d.message_id); else n.delete(d.message_id); setChecked(n); }}
                          />
                        )}
                        <Avatar name={name} size="sm" />
                        <span className={`min-w-0 flex-1 truncate font-medium ${done ? "text-muted-strong" : "text-ink"}`}>{name}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          {done ? (
                            <Pill tone="ok">
                              <Check size={12} strokeWidth={2.5} aria-hidden />
                              Sent
                            </Pill>
                          ) : (
                            <>
                              {amt != null && amt > 0 && <Pill tone="warn"><span className="tabular-nums">{money(amt)}</span></Pill>}
                              <Pill>
                                <ChannelIcon channel={d.channel} size={12} />
                                {CHANNEL_LABEL[d.channel]}
                              </Pill>
                            </>
                          )}
                        </span>
                      </label>
                      {!done && (
                        <>
                          {d.subject && <p className="mt-2 text-sm text-muted"><span className="font-medium text-muted-strong">Subject:</span> {d.subject}</p>}
                          <textarea aria-label={`Message to ${name}`} className={`${inputCls} mt-2 min-h-28 py-2 text-sm leading-relaxed`} value={body} onChange={(e) => setEdits({ ...edits, [d.message_id]: e.target.value })} />
                          {d.channel !== "email" && <p className="mt-1 text-right text-xs text-muted tabular-nums">{body.length} characters</p>}
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )
        )}
        {!started && drafts.length === 0 && calls && calls.every((c) => c.reason === "no_reply") && <Empty icon={Check}>Nobody owes anything. Nice.</Empty>}
      </section>

      <section className="space-y-3">
        <h2 className={h2Cls}>Call list</h2>
        {err ? (
          <ErrorCard text="Couldn't load the call list." retry={loadList} />
        ) : !calls ? (
          <SkeletonRows n={2} />
        ) : !calls.length ? (
          <Empty icon={PhoneOff}>No one to call.</Empty>
        ) : (
          <ul className={`${card} divide-y divide-line-soft overflow-hidden`}>
            {[...calls].sort((a, b) => b.amount_owed_cents - a.amount_owed_cents).map((c) => (
              <li key={c.guest_id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle">
                <Avatar name={c.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{c.name}</p>
                  <p className="text-sm text-muted tabular-nums">{REASON(c)}</p>
                </div>
                <a href={c.tel_link} className={btnRow} aria-label={`Call ${c.name}`}>
                  <Phone size={16} strokeWidth={2} aria-hidden />
                  Call
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {chosen.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur animate-[rise_200ms_ease-out]">
          <div className="mx-auto max-w-3xl">
            <button className={`${btnPrimary} min-h-12 w-full shadow-pop`} onClick={() => setConfirm(true)}>
              <Send size={18} strokeWidth={2} aria-hidden />
              Send {chosen.length} message{chosen.length === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      )}
      <ConfirmSheet open={confirm} onClose={() => setConfirm(false)} busy={busy} title={`Send ${chosen.length} message${chosen.length === 1 ? "" : "s"}?`} body={`${byChannel}. You can't unsend.`} confirm={`Send ${chosen.length}`} onConfirm={send} />
    </div>
  );
}
