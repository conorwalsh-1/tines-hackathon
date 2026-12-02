"use client";
import { useEffect, useRef, useState } from "react";
import type { Channel, GuestActions, InviteView, PaymentMethod } from "@/contracts/types";
import { Sheet } from "@/components/ui/Sheet";
import { amountDue } from "@/lib/rules";
import { money } from "@/lib/format";
import { themeCopy } from "@/design/copy";

export type RsvpFields = Omit<GuestActions["submit_rsvp"]["in"], "token">;

type Props = {
  view: InviteView;
  rsvp: "yes" | "maybe";
  startStep: 0 | 1 | 2;
  onClose: () => void;
  submit: (f: RsvpFields) => Promise<boolean>;
  pay: (coverIds: string[]) => Promise<void>;
  onDone: () => void;
  /** Lets the parent keep the sheet mounted while it animates out. */
  open?: boolean;
};

const CHANNELS: { id: Channel; icon: string; label: string }[] = [
  { id: "email", icon: "✉", label: "Email" },
  { id: "sms", icon: "💬", label: "SMS" },
  { id: "whatsapp", icon: "🟢", label: "WhatsApp" },
];

export function RsvpSheet({ view, rsvp, startStep, onClose, submit, pay, onDone, open = true }: Props) {
  const { guest: g, event } = view;
  const [step, setStep] = useState<0 | 1 | 2>(startStep);
  const [plusOne, setPlusOne] = useState(g.plus_one);
  const [plusName, setPlusName] = useState(g.plus_one_name ?? "");
  const [dietary, setDietary] = useState(g.dietary ?? "");
  const [answers, setAnswers] = useState<Record<string, string>>(g.answers ?? {});
  const [channel, setChannel] = useState<Channel>(g.preferred_channel ?? (g.email ? "email" : "sms"));
  const [consent, setConsent] = useState(g.channel_consent);
  const [consentErr, setConsentErr] = useState(false);
  const [busy, setBusy] = useState<null | "next" | "pay" | "cash">(null);
  const [cover, setCover] = useState<string[]>([]);
  // Optional text questions start collapsed behind a "+ label" button unless already answered.
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set(Object.keys(g.answers ?? {}).filter((k) => (g.answers ?? {})[k])));
  const headRef = useRef<HTMLHeadingElement>(null);

  const needsPay = rsvp === "yes" && event.price_cents > 0 && g.payment_status === "unpaid";
  // No phone → email is the only channel, so the contact step has nothing to ask.
  const askContact = !!g.phone;
  const steps: (0 | 1 | 2)[] = [0, ...(askContact ? [1 as const] : []), ...(needsPay ? [2 as const] : [])];
  const stepIdx = Math.max(0, steps.indexOf(step));
  useEffect(() => headRef.current?.focus(), [step]);

  const fields = (method?: PaymentMethod): RsvpFields => ({
    rsvp,
    plus_one: plusOne,
    plus_one_name: plusOne ? plusName.trim() || null : null,
    dietary: dietary.trim() || null,
    answers,
    preferred_channel: askContact ? channel : "email",
    channel_consent: !askContact || channel === "email" ? g.channel_consent : consent,
    payment_method: method ?? (rsvp === "yes" && event.price_cents > 0 ? (g.payment_method === "none" ? "online" : g.payment_method) : "none"),
  });

  async function saveContact() {
    if (askContact && channel !== "email" && !consent) return setConsentErr(true);
    setBusy("next");
    const ok = await submit(fields());
    setBusy(null);
    if (!ok) return;
    if (needsPay) setStep(2);
    else onDone();
  }

  const myDue = amountDue(event.price_cents, plusOne);
  const others = view.group.filter((m) => m.guest_id !== g.guest_id && m.payment_status === "unpaid");
  const sum = myDue + others.filter((m) => cover.includes(m.guest_id)).reduce((a, m) => a + m.amount_due_cents, 0);
  const has = (c: Channel) => (c === "email" ? !!g.email : !!g.phone);
  const next0 = () => (askContact ? setStep(1) : saveContact());

  return (
    <Sheet open={open} onClose={onClose} labelledBy="sheet-h" className="themed">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {steps.length > 1 && (
            <>
              <span className="flex items-center gap-1.5" aria-hidden>
                {steps.map((s) => (
                  <span key={s} className={`h-2 rounded-full transition-all duration-200 ${s === step ? "w-5 bg-[var(--t-primary)]" : "w-2 bg-black/15"}`} />
                ))}
              </span>
              <span className="sr-only">
                Step {stepIdx + 1} of {steps.length}
              </span>
            </>
          )}
        </div>
        {step === 0 && (
          <button className="t-link min-h-11 px-2 text-sm font-semibold disabled:opacity-60" disabled={busy !== null} onClick={next0}>
            Skip ›
          </button>
        )}
      </div>

      <div key={step} className="motion-safe:animate-[fade_150ms_ease-out]">
      {step === 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            next0();
          }}
          className="space-y-4"
        >
          <h2 id="sheet-h" ref={headRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
            Anything we should know?
          </h2>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
            <span>Bringing a plus-one?</span>
            <span className="relative inline-flex shrink-0">
              <input
                type="checkbox"
                role="switch"
                aria-checked={plusOne}
                className="peer relative h-6 w-11 cursor-pointer appearance-none rounded-full bg-black/15 transition-colors duration-200 checked:bg-[var(--t-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--t-primary)]"
                checked={plusOne}
                onChange={(e) => setPlusOne(e.target.checked)}
              />
              <span aria-hidden className="pointer-events-none absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(17,24,39,.25)] transition-transform duration-200 peer-checked:translate-x-5" />
            </span>
          </label>
          {plusOne && <Field label="Their name" value={plusName} onChange={setPlusName} autoComplete="off" />}
          <Field label="Dietary needs" hint="e.g. vegetarian, no nuts" value={dietary} onChange={setDietary} />
          {event.custom_questions.map((q) =>
            q.type === "select" ? (
              <label key={q.id} className="block">
                <span className="mb-1 block text-sm font-medium">{q.label}</span>
                <select className="min-h-12 w-full rounded-lg border border-black/20 bg-white px-3 text-gray-900" value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}>
                  <option value="">—</option>
                  {q.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            ) : revealed.has(q.id) ? (
              <Field key={q.id} label={q.label} value={answers[q.id] ?? ""} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} autoFocus={!(g.answers ?? {})[q.id]} />
            ) : (
              <button key={q.id} type="button" className="t-link -my-1 block min-h-11 text-left font-semibold" onClick={() => setRevealed(new Set(revealed).add(q.id))}>
                + {q.label}
              </button>
            ),
          )}
          <button className="t-btn min-h-12 w-full font-semibold disabled:opacity-60" disabled={busy !== null}>
            {askContact ? "Next" : busy === "next" ? "Saving…" : needsPay ? "Next" : "Done"}
          </button>
        </form>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <h2 id="sheet-h" ref={headRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
            How should we reach you?
          </h2>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Contact channel">
            {CHANNELS.map((c) => (
              <button
                key={c.id}
                role="radio"
                aria-checked={channel === c.id}
                disabled={!has(c.id)}
                onClick={() => {
                  setChannel(c.id);
                  setConsentErr(false);
                }}
                className={`min-h-11 rounded-full border-2 px-4 text-sm font-medium disabled:opacity-40 ${channel === c.id ? "border-[var(--t-primary)] bg-[var(--t-surface)]" : "border-black/15"}`}
              >
                <span aria-hidden>{c.icon} </span>
                {c.label}
                {channel === c.id && " ✓"}
              </button>
            ))}
          </div>
          {!g.phone && <p className="t-muted text-sm">SMS and WhatsApp need a phone number. Ask {view.organiser_name} to add yours.</p>}
          <p className="t-muted text-sm">
            {channel === "email" ? `Email · ${g.email ?? ""}` : g.phone ? `${channel === "sms" ? "SMS" : "WhatsApp"} · ${g.phone}` : "No phone number on file"}
          </p>
          {channel !== "email" && (
            <div>
              <label className="flex min-h-11 items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 accent-[var(--t-primary)]"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    setConsentErr(false);
                  }}
                  aria-describedby={consentErr ? "consent-err" : undefined}
                />
                <span>{channel === "sms" ? "OK to text me about this event" : "OK to message me on WhatsApp about this event"}</span>
              </label>
              {consentErr && (
                <p id="consent-err" className="mt-1 text-sm font-medium text-red-700">
                  Tick this so we can message you there
                </p>
              )}
            </div>
          )}
          <p className="t-muted text-sm">We&apos;ll only message you about this event.</p>
          <button className="t-btn min-h-12 w-full font-semibold disabled:opacity-60" disabled={busy !== null} onClick={saveContact}>
            {busy === "next" ? "Saving…" : needsPay ? "Next" : "Done"}
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 id="sheet-h" ref={headRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
            {themeCopy[event.theme].payHeading}
          </h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>{plusOne ? `You + ${plusName || "guest"}` : "You"}</span>
              <span className="tabular-nums">{money(myDue)}</span>
            </div>
            {others.map((m) => (
              <label key={m.guest_id} className="flex min-h-11 items-center justify-between gap-3">
                <span className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[var(--t-primary)]"
                    checked={cover.includes(m.guest_id)}
                    onChange={(e) => setCover(e.target.checked ? [...cover, m.guest_id] : cover.filter((x) => x !== m.guest_id))}
                  />
                  Also pay for {m.name.split(" ")[0]}
                </span>
                <span className="tabular-nums">{money(m.amount_due_cents)}</span>
              </label>
            ))}
            <div className="flex justify-between border-t border-black/10 pt-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{money(sum)}</span>
            </div>
          </div>
          <button
            className="t-btn min-h-12 w-full font-semibold disabled:opacity-60"
            disabled={busy !== null}
            onClick={async () => {
              setBusy("pay");
              await pay([g.guest_id, ...cover]);
              setBusy(null);
            }}
          >
            {busy === "pay" ? "Opening checkout…" : themeCopy[event.theme].payButton(money(sum))}
          </button>
          <button
            className="t-btn-2 min-h-12 w-full font-medium disabled:opacity-60"
            disabled={busy !== null}
            onClick={async () => {
              setBusy("cash");
              const ok = await submit(fields("cash"));
              setBusy(null);
              if (ok) onDone();
            }}
          >
            {busy === "cash" ? "Saving…" : themeCopy[event.theme].cashButton}
          </button>
          <p className="t-muted text-center text-xs">Secure test checkout. No real money.</p>
        </div>
      )}
      </div>
    </Sheet>
  );
}

function Field({ label, hint, value, onChange, autoComplete, autoFocus }: { label: string; hint?: string; value: string; onChange: (v: string) => void; autoComplete?: string; autoFocus?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input
        className="min-h-12 w-full rounded-lg border border-black/20 bg-white px-3 text-gray-900"
        value={value}
        placeholder={hint}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
