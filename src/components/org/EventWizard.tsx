"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CustomQuestion, Event, Guest, InviteView, OrgActions, Theme } from "@/contracts/types";
import { themes } from "@/design/tokens";
import { themeCopy } from "@/design/copy";
import { orgApi } from "@/lib/api";
import { day, fromDublin, money, toDublin, when } from "@/lib/format";
import { channelFor } from "@/lib/rules";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { themeVars, ThemeArt } from "@/components/invite/theme";
import { Description, EventHeader, Footer, GoingList, RsvpButtons } from "@/components/invite/parts";
import { parseLines } from "./GuestsTab";
import { ArrowLeft, ArrowRight, Check, Eye, Plus, X } from "lucide-react";
import { btnPrimary, btnSecondary, card, CHANNEL_LABEL, ConfirmSheet, inputCls, Label, Spinner } from "./ui";

type EventInput = OrgActions["create_event"]["in"];
export type Form = {
  title: string; date: string; start: string; end: string; venue_name: string; venue_address: string; area: string;
  price: string; deadline: string; description: string; capacity: string; show_guest_list: boolean; theme: Theme; questions: CustomQuestion[];
};
const THEMES = Object.keys(themes) as Theme[];
const BROADCAST: (keyof EventInput)[] = ["starts_at", "ends_at", "venue_name", "venue_address", "venue_maps_url", "description"];

function fromEvent(e: Event): Form {
  const s = toDublin(e.starts_at);
  return {
    title: e.title, date: s.date, start: s.time, end: e.ends_at ? toDublin(e.ends_at).time : "", venue_name: e.venue_name, venue_address: e.venue_address, area: e.area,
    price: String(e.price_cents / 100), deadline: toDublin(e.rsvp_deadline).date, description: e.description, capacity: e.capacity ? String(e.capacity) : "",
    show_guest_list: e.show_guest_list, theme: e.theme, questions: e.custom_questions,
  };
}
const blank: Form = { title: "", date: "", start: "19:30", end: "23:30", venue_name: "", venue_address: "", area: "", price: "", deadline: "", description: "", capacity: "", show_guest_list: true, theme: "christmas", questions: [] };

function defaultDeadline(date: string) {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 6);
  return d.toISOString().slice(0, 10);
}

function toInput(f: Form, venueMaps: string | null): EventInput {
  const starts = fromDublin(f.date, f.start);
  let ends: string | null = f.end ? fromDublin(f.date, f.end) : null;
  if (ends && ends <= starts) ends = new Date(new Date(ends).getTime() + 864e5).toISOString().replace(".000", ""); // past midnight
  return {
    title: f.title.trim(), theme: f.theme, description: f.description.trim(), starts_at: starts, ends_at: ends,
    venue_name: f.venue_name.trim(), venue_address: f.venue_address.trim(), venue_maps_url: venueMaps, area: f.area.trim() || f.venue_address.split(",").at(-1)?.trim() || "",
    price_cents: Math.round(parseFloat(f.price || "0") * 100), currency: "EUR", capacity: f.capacity ? Number(f.capacity) : null,
    rsvp_deadline: fromDublin(f.deadline || defaultDeadline(f.date), "23:59"), show_guest_list: f.show_guest_list, custom_questions: f.questions.filter((q) => q.label.trim()),
  };
}

function validate(f: Form): Record<string, string> {
  const e: Record<string, string> = {};
  if (!f.title.trim()) e.title = "Give your event a name";
  if (!f.date) e.date = "Pick a date";
  else if (fromDublin(f.date, f.start) < new Date().toISOString()) e.date = "Pick a date in the future";
  if (f.price === "" || isNaN(Number(f.price)) || Number(f.price) < 0) e.price = "Enter a price, or 0 for a free event";
  if (f.date && (f.deadline || defaultDeadline(f.date)) > f.date) e.deadline = "Reply-by date needs to be before the event";
  return e;
}

// ---------- Live preview ----------
function draftView(f: Form): InviteView {
  const starts = f.date ? fromDublin(f.date, f.start) : "2026-12-19T20:00:00Z";
  const ends = f.date && f.end ? fromDublin(f.date, f.end) : null;
  const price = Math.round(parseFloat(f.price || "0") * 100) || 0;
  const guest: Guest = {
    guest_id: "preview", event_id: "preview", token: "preview", group_id: null, name: "Aoife Byrne", email: null, phone: null, rsvp: "pending", plus_one: false, plus_one_name: null,
    dietary: null, answers: {}, preferred_channel: "email", channel_consent: false, payment_method: "none", payment_status: "unpaid", amount_due_cents: price, paid_by_guest_id: null,
    invited_at: null, responded_at: null, last_nudged_at: null,
  };
  return {
    event: {
      event_id: "preview", title: f.title || "Your event", theme: f.theme, description: f.description || "", starts_at: starts, ends_at: ends && ends > starts ? ends : null,
      venue_name: f.venue_name || "Venue", venue_address: f.venue_address || "Address", venue_maps_url: null, area: f.area, price_cents: price, currency: "EUR",
      capacity: null, rsvp_deadline: fromDublin(f.deadline || defaultDeadline(f.date) || "2026-12-13", "23:59") || starts, status: "draft", show_guest_list: f.show_guest_list,
      custom_questions: [], version: 1, updated_at: starts,
    },
    organiser_name: "Demo Organiser", guest, group: [], polls: [], going: f.show_guest_list ? ["Aoife", "Cian", "Niamh"] : null,
  };
}

export function PhonePreview({ f, scale = 1 }: { f: Form; scale?: number }) {
  const v = draftView(f);
  return (
    <div style={{ width: 300 * scale, height: 600 * scale }} className="mx-auto">
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }} className="relative h-[600px] w-[300px] overflow-hidden rounded-[44px] border-[10px] border-ink bg-ink shadow-[0_30px_60px_-20px_rgba(17,24,39,0.35),0_0_0_1px_rgba(17,24,39,0.08)]" aria-label="Invite preview" role="img">
        {/* Dynamic-island pill and glass reflection (decorative). */}
        <span aria-hidden className="absolute top-2 left-1/2 z-20 h-[22px] w-[88px] -translate-x-1/2 rounded-full bg-ink" />
        <span aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-[34px] bg-[linear-gradient(115deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.04)_28%,transparent_42%)]" />
        <div key={f.theme} style={themeVars(f.theme)} className="themed h-full overflow-hidden rounded-[34px] select-none motion-safe:animate-[fade_200ms_ease-out]" inert>
          <div className="origin-top-left scale-[0.718]" style={{ width: 390 }}>
            <div className="space-y-5">
              <EventHeader event={v.event} organiser={v.organiser_name} />
              <RsvpButtons event={v.event} guest={v.guest} onPick={() => {}} />
              <Description text={v.event.description} />
              <GoingList going={v.going} />
              <Footer />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Wizard ----------
export function EventWizard({ existing }: { existing?: Event }) {
  const router = useRouter();
  const toast = useToast();
  const edit = !!existing;
  const steps = edit ? (["Basics", "Theme"] as const) : (["Basics", "Theme", "Guests", "Review"] as const);
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(existing ? fromEvent(existing) : blank);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [guestText, setGuestText] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [created, setCreated] = useState<{ event: Event; n: number; channels: string } | null>(null);
  const [broadcast, setBroadcast] = useState<{ input: Partial<EventInput>; summary: string; n: number } | null>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrs((e) => ({ ...e, [k === "start" ? "date" : k]: "" }));
  };
  const guests = parseLines(guestText).filter((g) => g.name);

  function next() {
    if (steps[step] === "Basics") {
      const e = validate(f);
      setErrs(e);
      if (Object.values(e).some(Boolean)) return;
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
    window.scrollTo({ top: 0 });
  }

  async function create() {
    const e = validate(f);
    if (Object.values(e).some(Boolean)) {
      setErrs(e);
      setStep(0);
      return;
    }
    setBusy(true);
    const r = await orgApi("create_event", toInput(f, null));
    if (!r.ok) {
      setBusy(false);
      return toast("Didn't save. Try again", { tone: "error" });
    }
    let n = 0, channels = "";
    if (guests.length) {
      const g = await orgApi("add_guests", { event_id: r.data.event.event_id, guests });
      if (g.ok) {
        n = g.data.added.length;
        const by: Record<string, number> = {};
        g.data.added.forEach((x) => (by[channelFor(x)] = (by[channelFor(x)] ?? 0) + 1));
        channels = Object.entries(by).map(([c, k]) => `${k} by ${CHANNEL_LABEL[c as keyof typeof CHANNEL_LABEL]}`).join(" · ");
        if (g.data.invalid.length) toast(`${g.data.invalid.length} guest row(s) need fixing on the dashboard`, { tone: "error" });
      } else toast("Event saved, but guests didn't. Add them from the dashboard", { tone: "error" });
    }
    setBusy(false);
    if (n) setCreated({ event: r.data.event, n, channels });
    else router.push(`/events/${r.data.event.event_id}`);
  }

  async function sendNow() {
    if (!created) return;
    setBusy(true);
    const r = await orgApi("send_invites", { event_id: created.event.event_id });
    setBusy(false);
    if (r.ok) toast(`✓ Invites sent to ${r.data.queued} guests`);
    else toast("Invites didn't send. Use Send on the dashboard", { tone: "error" });
    router.push(`/events/${created.event.event_id}`);
  }

  async function save(input?: Partial<EventInput>) {
    if (!existing) return;
    const e = validate(f);
    if (Object.values(e).some(Boolean)) {
      setErrs(e);
      setStep(0);
      return;
    }
    const full = toInput(f, existing.venue_maps_url);
    const changed = BROADCAST.filter((k) => JSON.stringify(full[k]) !== JSON.stringify(existing[k as keyof Event]));
    if (!input && changed.length && existing.status === "sent") {
      const dash = await orgApi("get_dashboard", { event_id: existing.event_id });
      const n = dash.ok ? dash.data.guests.filter((g) => g.rsvp === "yes" || g.rsvp === "maybe").length : 0;
      const summary = [
        changed.includes("venue_name") || changed.includes("venue_address") ? `📍 New venue: ${full.venue_name}, ${full.venue_address}` : "",
        changed.includes("starts_at") || changed.includes("ends_at") ? `📅 New time: ${when(full.starts_at, full.ends_at)}` : "",
        changed.includes("description") ? "📝 Updated details" : "",
      ].filter(Boolean).join("\n");
      return setBroadcast({ input: full, summary, n });
    }
    setBusy(true);
    const r = await orgApi("update_event", { event_id: existing.event_id, ...(input ?? full) });
    setBusy(false);
    setBroadcast(null);
    if (!r.ok) return toast("Didn't save. Try again", { tone: "error" });
    toast(r.data.broadcast ? `✓ Saved · guests told` : "✓ Saved");
    router.push(`/events/${existing.event_id}`);
  }

  const err = (k: string) => errs[k] && <p className="mt-1 text-sm font-medium text-danger">{errs[k]}</p>;

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 pt-6 lg:grid-cols-[440px_1fr] lg:pt-10">
      <div className="min-w-0 space-y-6 pb-28 lg:pb-10">
        <div>
          {edit ? (
            <>
              <p className="text-sm font-medium text-muted">Edit event</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink lg:text-3xl">{existing.title}</h1>
              <div className="mt-4 inline-flex rounded-lg bg-subtle p-1" role="tablist" aria-label="Edit sections">
                {steps.map((s, i) => (
                  <button key={s} role="tab" aria-selected={i === step} onClick={() => setStep(i)} className={`min-h-11 rounded-md px-5 text-sm font-semibold transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-primary ${i === step ? "bg-white text-ink shadow-card ring-1 ring-black/5" : "text-muted-strong hover:text-ink"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-muted" aria-live="polite">
                Step {step + 1} of {steps.length} · <span className="text-ink">{steps[step]}</span>
              </p>
              <div className="mt-2.5 flex gap-1.5" aria-hidden>
                {steps.map((s, i) => (
                  <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                    <span className={`block h-full rounded-full bg-primary transition-[width] duration-300 ease-out ${i <= step ? "w-full" : "w-0"}`} />
                  </span>
                ))}
              </div>
              <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink lg:text-3xl">{steps[step] === "Basics" ? "New event" : steps[step] === "Theme" ? "Pick a theme" : steps[step] === "Guests" ? "Add guests" : "Review"}</h1>
            </>
          )}
        </div>

        {steps[step] === "Basics" && (
          <div className="space-y-4 [&_label]:min-w-0">
            <Label text="Title"><input className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Team Christmas Party" />{err("title")}</Label>
            <div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_1fr_1fr]">
                <div className="col-span-2 min-w-0 sm:col-span-1"><Label text="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => set("date", e.target.value)} /></Label></div>
                <Label text="Start"><input type="time" className={inputCls} value={f.start} onChange={(e) => set("start", e.target.value)} /></Label>
                <Label text="End"><input type="time" className={inputCls} value={f.end} onChange={(e) => set("end", e.target.value)} /></Label>
              </div>
              {err("date")}
            </div>
            <Label text="Venue name"><input className={inputCls} value={f.venue_name} onChange={(e) => set("venue_name", e.target.value)} placeholder="The Locke Bar" /></Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr]">
              <Label text="Address"><input className={inputCls} value={f.venue_address} onChange={(e) => set("venue_address", e.target.value)} /></Label>
              <Label text="Area"><input className={inputCls} value={f.area} onChange={(e) => set("area", e.target.value)} placeholder="Limerick" /></Label>
            </div>
            <div className="grid grid-cols-2 items-start gap-2">
              <Label text="Price (€, 0 = free)"><input inputMode="decimal" className={inputCls} value={f.price} onChange={(e) => set("price", e.target.value.replace(/[^\d.]/g, ""))} placeholder="25" />{err("price")}</Label>
              <Label text="Reply by"><input type="date" className={inputCls} value={f.deadline || defaultDeadline(f.date)} onChange={(e) => set("deadline", e.target.value)} />{err("deadline")}</Label>
            </div>
            <Label text="Description"><textarea className={`${inputCls} min-h-24 py-2`} value={f.description} onChange={(e) => set("description", e.target.value)} /></Label>
            <Label text="Capacity (optional)"><input inputMode="numeric" className={inputCls} value={f.capacity} onChange={(e) => set("capacity", e.target.value.replace(/\D/g, ""))} /></Label>
            <label className="flex min-h-11 items-center justify-between gap-3">
              <span className="text-sm font-medium text-ink">Show guests who&apos;s going</span>
              <input type="checkbox" role="switch" className="size-5 accent-primary" checked={f.show_guest_list} onChange={(e) => set("show_guest_list", e.target.checked)} />
            </label>
            <fieldset className="space-y-2 border-t border-line-soft pt-4">
              <legend className="sr-only">Custom questions</legend>
              <p className="text-sm font-medium text-ink" aria-hidden>Custom questions</p>
              {f.questions.map((q, i) => (
                <div key={q.id} className={`${card} space-y-2 p-3`}>
                  <div className="flex gap-2">
                    <input aria-label="Question" className={inputCls} value={q.label} placeholder="Any song requests?" onChange={(e) => set("questions", f.questions.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                    <button className={`${btnSecondary} w-11 shrink-0 px-0`} aria-label="Remove question" onClick={() => set("questions", f.questions.filter((_, j) => j !== i))}><X size={18} aria-hidden /></button>
                  </div>
                  <div className="flex min-w-0 items-center gap-2 text-sm">
                    <select aria-label="Answer type" className={`${inputCls} w-36 shrink-0`} value={q.type} onChange={(e) => set("questions", f.questions.map((x, j) => (j === i ? { ...x, type: e.target.value as CustomQuestion["type"] } : x)))}>
                      <option value="text">Text answer</option>
                      <option value="select">Pick one</option>
                    </select>
                    {q.type === "select" && <input aria-label="Options, comma separated" className={inputCls} placeholder="Options, comma separated" value={(q.options ?? []).join(", ")} onChange={(e) => set("questions", f.questions.map((x, j) => (j === i ? { ...x, options: e.target.value.split(",").map((s) => s.trim()) } : x)))} />}
                  </div>
                </div>
              ))}
              <button className={`${btnSecondary} text-sm`} onClick={() => set("questions", [...f.questions, { id: `q_${Date.now().toString(36)}`, label: "", type: "text" }])}><Plus size={16} aria-hidden />Add question</button>
            </fieldset>
          </div>
        )}

        {steps[step] === "Theme" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3">
              {THEMES.map((t) => {
                const on = f.theme === t;
                return (
                  <button key={t} aria-pressed={on} onClick={() => set("theme", t)} style={themeVars(t)} className={`themed relative min-w-0 overflow-hidden rounded-2xl text-left transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-px hover:shadow-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${on ? "shadow-pop ring-2 ring-primary ring-offset-2 ring-offset-canvas" : "ring-1 ring-black/10"}`}>
                    <ThemeArt theme={t} className="h-16" />
                    <div className="p-3">
                      <p className="t-heading truncate text-lg font-bold">{f.title || "Your event"}</p>
                      <p className="t-muted text-sm">{themes[t].emoji} {themes[t].label}</p>
                      <span className="t-btn mt-2 inline-block px-2 py-0.5 text-xs font-semibold">{themeCopy[t].yes}</span>
                    </div>
                    {on && (
                      <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-primary text-white shadow-card ring-2 ring-white motion-safe:animate-[pop-bounce_250ms_ease-out]" aria-hidden>
                        <Check size={16} strokeWidth={2.5} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="overflow-hidden lg:hidden">
              <PhonePreview f={f} scale={0.8} />
            </div>
          </div>
        )}

        {steps[step] === "Guests" && (
          <div className="space-y-4">
            <Label text="One per line: Name, email, phone, group">
              <textarea className={`${inputCls} min-h-44 py-2 font-mono text-sm`} value={guestText} onChange={(e) => setGuestText(e.target.value)} placeholder={"Aoife Byrne, aoife@example.com, , Byrnes\nCian Byrne, cian@example.com, , Byrnes\nSeán Murphy, , +353870000004"} />
            </Label>
            <p className="text-sm text-muted">Same group = they can pay for each other (e.g. a couple). You can also add guests later from the dashboard.</p>
            <Label text="Or upload a CSV">
              <input type="file" accept=".csv,text/csv" className="block min-h-11 w-full min-w-0 text-sm text-muted-strong file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-subtle file:px-4 file:font-semibold file:text-ink hover:file:bg-line" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setGuestText((await file.text()).trim()); }} />
            </Label>
            {guests.length > 0 && <p className="inline-flex items-center gap-1.5 text-sm font-medium text-ok"><Check size={16} aria-hidden />{guests.length} guest{guests.length === 1 ? "" : "s"} ready to add</p>}
          </div>
        )}

        {steps[step] === "Review" && (
          <div className={`${card} divide-y divide-line-soft`}>
            <p className="flex items-center gap-2 p-4 text-lg font-semibold text-ink"><span aria-hidden>{themes[f.theme].emoji}</span>{f.title || "Untitled"}</p>
            <dl className="space-y-2.5 p-4 text-sm">
              {[
                ["When", f.date ? when(fromDublin(f.date, f.start), f.end ? fromDublin(f.date, f.end) : null) : "No date yet"],
                ["Where", f.venue_name ? `${f.venue_name}${f.venue_address ? `, ${f.venue_address}` : ""}` : "No venue yet"],
                ["Price", Number(f.price) > 0 ? `${money(Math.round(Number(f.price) * 100))} per person` : "Free"],
                ["Reply by", f.date ? day(fromDublin(f.deadline || defaultDeadline(f.date), "12:00")) : "—"],
                ["Theme", themes[f.theme].label],
                ["Guests", `${guests.length} guest${guests.length === 1 ? "" : "s"}`],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6rem_1fr] gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0 font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <div className="mx-auto flex max-w-[440px] gap-2 lg:mx-0">
            {!edit && step > 0 && <button className={btnSecondary} onClick={() => setStep(step - 1)}><ArrowLeft size={18} aria-hidden />Back</button>}
            <button className={`${btnSecondary} lg:hidden`} onClick={() => setPreview(true)}><Eye size={18} aria-hidden />Preview</button>
            {edit ? (
              <button className={`${btnPrimary} flex-1`} onClick={() => save()} disabled={busy}>{busy ? <><Spinner />Saving…</> : <><Check size={18} aria-hidden />Save changes</>}</button>
            ) : step < steps.length - 1 ? (
              <button className={`${btnPrimary} flex-1`} onClick={next}>Next<ArrowRight size={18} aria-hidden /></button>
            ) : (
              <button className={`${btnPrimary} flex-1`} onClick={create} disabled={busy}>{busy ? <><Spinner />Creating…</> : <><Check size={18} aria-hidden />Create event</>}</button>
            )}
          </div>
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-24 flex flex-col items-center">
          <p className="mb-4 text-xs font-semibold tracking-wider text-muted uppercase">Live preview</p>
          <PhonePreview f={f} />
        </div>
      </aside>

      <Sheet open={preview} onClose={() => setPreview(false)} labelledBy="pv-h" className="bg-canvas text-ink">
        <h2 id="pv-h" className="mb-3 text-lg font-semibold">Preview</h2>
        <PhonePreview f={f} scale={0.9} />
      </Sheet>

      <ConfirmSheet
        open={!!created}
        onClose={() => created && router.push(`/events/${created.event.event_id}`)}
        busy={busy}
        title={`Send invites to ${created?.n} guest${created?.n === 1 ? "" : "s"}?`}
        body={created && `${created.channels}. SMS and WhatsApp are simulated in this demo.`}
        confirm="Send now"
        onConfirm={sendNow}
        extra={<button className={btnSecondary} onClick={() => created && router.push(`/events/${created.event.event_id}`)}>Not yet</button>}
      />
      <ConfirmSheet
        open={!!broadcast}
        onClose={() => setBroadcast(null)}
        busy={busy}
        title="Tell guests about the change?"
        body={
          <>
            <p className="rounded-2xl rounded-bl-sm bg-subtle p-3 text-sm whitespace-pre-line">{broadcast?.summary}</p>
            <p className="mt-2">Goes to {broadcast?.n} guests who are going or maybe.</p>
          </>
        }
        confirm={`Save and notify ${broadcast?.n ?? ""}`}
        onConfirm={() => broadcast && save(broadcast.input)}
      />
    </div>
  );
}
