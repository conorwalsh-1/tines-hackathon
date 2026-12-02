"use client";
import { appHref } from "@/lib/params";
import { useState } from "react";
import type { DashboardView, Guest, OrgActions } from "@/contracts/types";
import { orgApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { money } from "@/lib/format";
import { channelFor } from "@/lib/rules";
import { ArrowUpRight, Banknote, Check, CircleCheck, CircleDashed, CircleHelp, CircleX, ClipboardPaste, Copy, Hourglass, Leaf, Send, Undo2, Upload, UserPlus, Users, type LucideIcon } from "lucide-react";
import { Avatar, btnPrimary, btnRow, btnSecondary, card, CHANNEL_LABEL, ChannelIcon, Empty, guestStatus, inputCls, Label, Pill, type Tone } from "./ui";

export const FILTERS: { id: string; label: string; test: (g: Guest) => boolean }[] = [
  { id: "all", label: "All", test: () => true },
  { id: "going", label: "Going", test: (g) => g.rsvp === "yes" },
  { id: "owes", label: "Owes", test: (g) => g.rsvp === "yes" && g.payment_status === "unpaid" && g.payment_method !== "cash" },
  { id: "cash", label: "Cash", test: (g) => g.rsvp === "yes" && g.payment_status === "unpaid" && g.payment_method === "cash" },
  { id: "noreply", label: "No reply", test: (g) => !!g.invited_at && g.rsvp === "pending" },
  { id: "maybe", label: "Maybe", test: (g) => g.rsvp === "maybe" },
  { id: "notinvited", label: "Not invited", test: (g) => !g.invited_at && g.rsvp === "pending" },
];

/** guestStatus strings carry legacy glyph prefixes ("✓ Going", "⏳ €25"); drop them, we draw lucide icons instead. */
const strip = (s: string) => s.replace(/^[^\p{L}\p{N}€]+/u, "").trim();

type StatusPill = { label: string; icon: LucideIcon; tone: Tone };
function statusPills(g: Guest, all: Guest[]): StatusPill[] {
  const s = guestStatus(g, all);
  const rsvp: StatusPill =
    !g.invited_at && g.rsvp === "pending" ? { label: strip(s.rsvp), icon: CircleDashed, tone: "muted" } :
    g.rsvp === "yes" ? { label: strip(s.rsvp), icon: Check, tone: "ok" } :
    g.rsvp === "no" ? { label: strip(s.rsvp), icon: CircleX, tone: "muted" } :
    { label: strip(s.rsvp), icon: CircleHelp, tone: "muted" };
  if (!s.pay) return [rsvp];
  const pay: StatusPill =
    g.payment_status === "refund_due" ? { label: strip(s.pay), icon: Undo2, tone: "danger" } :
    g.payment_status === "paid_online" || g.payment_status === "paid_cash" ? { label: strip(s.pay), icon: CircleCheck, tone: "ok" } :
    g.payment_method === "cash" ? { label: strip(s.pay), icon: Banknote, tone: "warn" } :
    { label: `Owes ${strip(s.pay)}`, icon: Hourglass, tone: "warn" };
  return [rsvp, pay];
}

function StatusPills({ g, all }: { g: Guest; all: Guest[] }) {
  return (
    <>
      {statusPills(g, all).map(({ label, icon: I, tone }) => (
        <Pill key={label} tone={tone}>
          <I size={12} strokeWidth={2.25} aria-hidden />
          {label}
        </Pill>
      ))}
    </>
  );
}

export function GuestsTab({ view, filter, setFilter, onAdd, onSend, onCash }: { view: DashboardView; filter: string; setFilter: (f: string) => void; onAdd: () => void; onSend: (g: Guest) => void; onCash: (g: Guest) => void }) {
  const [open, setOpen] = useState<Guest | null>(null);
  const toast = useToast();
  const f = FILTERS.find((x) => x.id === filter) ?? FILTERS[0];
  const list = view.guests.filter(f.test);
  return (
    <div className="space-y-3">
      <div className="scroll-fade -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((x) => {
          const n = view.guests.filter(x.test).length;
          const on = x.id === f.id;
          return (
            <button
              key={x.id}
              aria-pressed={on}
              onClick={() => setFilter(x.id)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-[background-color,color,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                on ? "bg-primary text-white shadow-card" : "bg-white text-ink-2 ring-1 ring-line hover:bg-subtle"
              } ${n === 0 && !on ? "opacity-50" : ""}`}
            >
              {x.label}
              <span className={`tabular-nums ${on ? "text-white/70" : "text-muted"}`}>{n}</span>
            </button>
          );
        })}
      </div>
      {!view.guests.length ? (
        <Empty icon={Users} action={<button className={btnPrimary} onClick={onAdd}><UserPlus size={18} strokeWidth={2} aria-hidden />Add guests</button>}>
          No guests yet. Paste a list from your group chat or upload a CSV.
        </Empty>
      ) : (
        <ul className={`${card} divide-y divide-line-soft overflow-hidden`}>
          {list.map((g) => {
            const ch = channelFor(g);
            return (
              <li key={g.guest_id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle">
                <button className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" onClick={() => setOpen(g)}>
                  <Avatar name={g.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate font-medium text-ink">{g.name}</span>
                      {g.plus_one && <span className="shrink-0 text-sm text-muted">+{g.plus_one_name ?? "1"}</span>}
                      {g.dietary && (
                        <span title={g.dietary} className="shrink-0 text-ok">
                          <Leaf size={14} strokeWidth={2} aria-hidden />
                          <span className="sr-only">Dietary: {g.dietary}</span>
                        </span>
                      )}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      <StatusPills g={g} all={view.guests} />
                    </span>
                  </span>
                </button>
                {!g.invited_at && g.rsvp === "pending" && (
                  <button className={btnRow} onClick={() => onSend(g)} aria-label={`Send invite to ${g.name}`}>
                    <Send size={16} strokeWidth={2} aria-hidden />
                    Send
                  </button>
                )}
                <span className="grid w-6 place-items-center" title={CHANNEL_LABEL[ch]}>
                  <ChannelIcon channel={ch} />
                  <span className="sr-only">{CHANNEL_LABEL[ch]}</span>
                </span>
              </li>
            );
          })}
          {!list.length && <li className="px-4 py-6 text-center text-sm text-muted">Nobody here.</li>}
        </ul>
      )}
      {view.guests.length > 0 && (
        <button className={`${btnSecondary} w-full`} onClick={onAdd}>
          <UserPlus size={18} strokeWidth={2} aria-hidden />
          Add guests
        </button>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)} labelledBy="gd-h" className="bg-white text-ink">
        {open && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={open.name} />
              <div className="min-w-0">
                <h2 id="gd-h" className="truncate text-xl font-semibold tracking-tight text-ink">
                  {open.name}
                </h2>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <StatusPills g={open} all={view.guests} />
                </div>
              </div>
            </div>
            <dl className="divide-y divide-line-soft rounded-control ring-1 ring-line text-sm">
              <Row k="Contact">{[open.email, open.phone].filter(Boolean).join(" · ") || "—"}</Row>
              <Row k="Channel">
                <span className="inline-flex items-center gap-1.5">
                  <ChannelIcon channel={channelFor(open)} />
                  {CHANNEL_LABEL[channelFor(open)]}
                </span>
              </Row>
              {open.plus_one && <Row k="Plus-one">{open.plus_one_name ?? "Yes"}</Row>}
              {open.dietary && <Row k="Dietary">{open.dietary}</Row>}
              {view.event.custom_questions.map((q) => (open.answers?.[q.id] ? <Row key={q.id} k={q.label}>{open.answers[q.id]}</Row> : null))}
              <Row k="Due"><span className="tabular-nums">{money(open.amount_due_cents)}</span></Row>
            </dl>
            <div className="flex flex-col gap-2 pt-1">
              {open.rsvp === "yes" && open.payment_status === "unpaid" && (
                <button className={btnPrimary} onClick={() => { onCash(open); setOpen(null); }}>
                  <Banknote size={18} strokeWidth={2} aria-hidden />
                  Mark cash paid
                </button>
              )}
              <button
                className={btnSecondary}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${location.origin}${appHref(`/i/${open.token}`)}`);
                    toast("✓ Invite link copied");
                  } catch {
                    toast(`${location.origin}${appHref(`/i/${open.token}`)}`);
                  }
                }}
              >
                <Copy size={18} strokeWidth={2} aria-hidden />
                Copy invite link
              </button>
              <a className={btnSecondary} href={appHref(`/i/${open.token}`)} target="_blank" rel="noreferrer">
                Open their invite
                <ArrowUpRight size={18} strokeWidth={2} aria-hidden />
              </a>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3 px-3 py-2.5">
      <dt className="text-muted">{k}</dt>
      <dd className="min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}

type NewGuest = OrgActions["add_guests"]["in"]["guests"][number];

export function parseLines(text: string): NewGuest[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l, i) => !(i === 0 && /^name\s*,/i.test(l)))
    .map((l) => {
      const [name = "", a = "", b = "", group = ""] = l.split(/[,\t;]/).map((s) => s.trim());
      // Accept email and phone in either order.
      const email = [a, b].find((x) => x.includes("@")) || null;
      const phone = [a, b].find((x) => x && !x.includes("@")) || null;
      return { name, email, phone, ...(group ? { group } : {}) };
    });
}

const MODES = [
  { id: "one", label: "One by one", icon: UserPlus },
  { id: "paste", label: "Paste", icon: ClipboardPaste },
  { id: "csv", label: "CSV", icon: Upload },
] as const;

export function AddGuestsSheet({ open, onClose, eventId, onDone }: { open: boolean; onClose: () => void; eventId: string; onDone: () => void }) {
  const toast = useToast();
  const [mode, setMode] = useState<"one" | "paste" | "csv">("one");
  const [one, setOne] = useState({ name: "", email: "", phone: "", group: "" });
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function submit(rows: NewGuest[]) {
    if (!rows.length) return;
    setBusy(true);
    const r = await orgApi("add_guests", { event_id: eventId, guests: rows });
    setBusy(false);
    if (!r.ok) return toast("Didn't save. Try again", { tone: "error" });
    const { added, skipped_duplicates: d, invalid } = r.data;
    setResult(
      [`Added ${added.length}`, d.length ? `Skipped ${d.length} duplicate${d.length > 1 ? "s" : ""}` : "", invalid.length ? `${invalid.length} row(s) need fixing (${invalid.map((x) => `row ${x.row + 1}: ${x.reason.toLowerCase()}`).join("; ")})` : ""]
        .filter(Boolean)
        .join(" · "),
    );
    setOne({ name: "", email: "", phone: "", group: "" });
    setPaste("");
    onDone();
  }

  const n = parseLines(paste).length;
  return (
    <Sheet open={open} onClose={() => { setResult(null); onClose(); }} labelledBy="add-h" className="bg-white text-ink">
      <h2 id="add-h" className="text-xl font-semibold tracking-tight text-ink">
        Add guests
      </h2>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-subtle p-1" role="tablist">
        {MODES.map(({ id, label, icon: I }) => (
          <button
            key={id}
            role="tab"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${mode === id ? "bg-white text-ink shadow-card" : "text-muted-strong hover:text-ink"}`}
          >
            <I size={16} strokeWidth={2} aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {mode === "one" && (
          <form onSubmit={(e) => { e.preventDefault(); submit([{ name: one.name, email: one.email || null, phone: one.phone || null, ...(one.group ? { group: one.group } : {}) }]); }} className="space-y-3">
            <Label text="Name"><input className={inputCls} value={one.name} onChange={(e) => setOne({ ...one, name: e.target.value })} required /></Label>
            <Label text="Email"><input type="email" className={inputCls} value={one.email} onChange={(e) => setOne({ ...one, email: e.target.value })} /></Label>
            <Label text="Phone"><input type="tel" className={inputCls} value={one.phone} onChange={(e) => setOne({ ...one, phone: e.target.value })} /></Label>
            <Label text="Group (optional, e.g. a couple)"><input className={inputCls} value={one.group} onChange={(e) => setOne({ ...one, group: e.target.value })} /></Label>
            <button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? "Adding…" : "Add guest"}</button>
          </form>
        )}
        {mode === "paste" && (
          <>
            <Label text="One per line: Name, email, phone, group">
              <textarea className={`${inputCls} min-h-36 py-2 font-mono text-sm`} value={paste} placeholder={"Aoife Byrne, aoife@example.com, 087 123 4567\nCian Walsh, , 086 765 4321"} onChange={(e) => setPaste(e.target.value)} />
            </Label>
            <button className={`${btnPrimary} w-full`} disabled={busy || !paste.trim()} onClick={() => submit(parseLines(paste))}>
              {busy ? "Adding…" : `Add ${n || ""} guest${n === 1 ? "" : "s"}`}
            </button>
          </>
        )}
        {mode === "csv" && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink">CSV file (Name, email, phone, group)</span>
            <span className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-canvas px-4 py-6 text-center transition-colors hover:border-muted hover:bg-subtle focus-within:border-primary">
              <span className="grid size-10 place-items-center rounded-full bg-white text-muted-strong shadow-card" aria-hidden>
                <Upload size={18} strokeWidth={2} />
              </span>
              <span className="text-sm font-medium text-ink">{busy ? "Uploading…" : "Choose a .csv file"}</span>
              <span className="text-xs text-muted">First row can be a header</span>
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) submit(parseLines(await f.text())); e.target.value = ""; }} />
            </span>
          </label>
        )}
        {result && (
          <p role="status" className="flex items-start gap-2 rounded-control bg-ok-bg p-3 text-sm text-ok-ink">
            <CircleCheck size={16} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0" />
            {result}
          </p>
        )}
      </div>
    </Sheet>
  );
}
