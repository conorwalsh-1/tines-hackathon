"use client";
import { appHref } from "@/lib/params";
import { useState } from "react";
import type { DashboardView, Guest, OrgActions } from "@/contracts/types";
import { orgApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { money } from "@/lib/format";
import { channelFor } from "@/lib/rules";
import { btnPrimary, btnSecondary, card, CHANNEL_ICON, CHANNEL_LABEL, Empty, guestStatus, inputCls, Label, toneCls } from "./ui";

export const FILTERS: { id: string; label: string; test: (g: Guest) => boolean }[] = [
  { id: "all", label: "All", test: () => true },
  { id: "going", label: "Going", test: (g) => g.rsvp === "yes" },
  { id: "owes", label: "Owes", test: (g) => g.rsvp === "yes" && g.payment_status === "unpaid" && g.payment_method !== "cash" },
  { id: "cash", label: "Cash", test: (g) => g.rsvp === "yes" && g.payment_status === "unpaid" && g.payment_method === "cash" },
  { id: "noreply", label: "No reply", test: (g) => !!g.invited_at && g.rsvp === "pending" },
  { id: "maybe", label: "Maybe", test: (g) => g.rsvp === "maybe" },
  { id: "notinvited", label: "Not invited", test: (g) => !g.invited_at && g.rsvp === "pending" },
];

export function GuestsTab({ view, filter, setFilter, onAdd, onSend, onCash }: { view: DashboardView; filter: string; setFilter: (f: string) => void; onAdd: () => void; onSend: (g: Guest) => void; onCash: (g: Guest) => void }) {
  const [open, setOpen] = useState<Guest | null>(null);
  const toast = useToast();
  const f = FILTERS.find((x) => x.id === filter) ?? FILTERS[0];
  const list = view.guests.filter(f.test);
  return (
    <div className="space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((x) => (
          <button key={x.id} aria-pressed={x.id === f.id} onClick={() => setFilter(x.id)} className={`min-h-10 shrink-0 rounded-full border px-3 text-sm font-medium ${x.id === f.id ? "border-[#1F2937] bg-[#1F2937] text-white" : "border-[#E5E7EB] bg-white"}`}>
            {x.label} {view.guests.filter(x.test).length}
          </button>
        ))}
      </div>
      {!view.guests.length ? (
        <Empty>No guests yet. Paste a list from your group chat or upload a CSV.</Empty>
      ) : (
        <ul className={`${card} divide-y divide-[#E5E7EB]`}>
          {list.map((g) => {
            const s = guestStatus(g, view.guests);
            return (
              <li key={g.guest_id}>
                <div className="flex items-center gap-2 px-4 py-3">
                  <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(g)}>
                    <p className="truncate font-medium">
                      {g.name}
                      {g.plus_one && <span className="text-[#6B7280]"> +{g.plus_one_name ?? "1"}</span>}
                      {g.dietary && <span title={g.dietary}> 🥗</span>}
                    </p>
                    <p className={`text-sm ${toneCls[s.tone]}`}>
                      {s.rsvp}
                      {s.pay && ` · ${s.pay}`}
                    </p>
                  </button>
                  {!g.invited_at && g.rsvp === "pending" && (
                    <button className={btnSecondary} onClick={() => onSend(g)}>
                      Send
                    </button>
                  )}
                  <span className="w-6 text-center" title={CHANNEL_LABEL[channelFor(g)]}>
                    <span aria-hidden>{CHANNEL_ICON[channelFor(g)]}</span>
                    <span className="sr-only">{CHANNEL_LABEL[channelFor(g)]}</span>
                  </span>
                </div>
              </li>
            );
          })}
          {!list.length && <li className="p-4 text-center text-[#6B7280]">Nobody here.</li>}
        </ul>
      )}
      <button className={`${btnSecondary} w-full`} onClick={onAdd}>
        + Add guests
      </button>

      <Sheet open={!!open} onClose={() => setOpen(null)} labelledBy="gd-h" className="bg-white text-[#111827]">
        {open && (
          <div className="space-y-3">
            <h2 id="gd-h" className="text-xl font-semibold">
              {open.name}
            </h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-[#6B7280]">Status</dt>
              <dd>{[guestStatus(open, view.guests).rsvp, guestStatus(open, view.guests).pay].filter(Boolean).join(" · ")}</dd>
              <dt className="text-[#6B7280]">Contact</dt>
              <dd>{[open.email, open.phone].filter(Boolean).join(" · ") || "—"}</dd>
              <dt className="text-[#6B7280]">Channel</dt>
              <dd>
                {CHANNEL_ICON[channelFor(open)]} {CHANNEL_LABEL[channelFor(open)]}
              </dd>
              {open.plus_one && (
                <>
                  <dt className="text-[#6B7280]">Plus-one</dt>
                  <dd>{open.plus_one_name ?? "Yes"}</dd>
                </>
              )}
              {open.dietary && (
                <>
                  <dt className="text-[#6B7280]">Dietary</dt>
                  <dd>{open.dietary}</dd>
                </>
              )}
              {view.event.custom_questions.map((q) =>
                open.answers?.[q.id] ? (
                  <div key={q.id} className="contents">
                    <dt className="text-[#6B7280]">{q.label}</dt>
                    <dd>{open.answers[q.id]}</dd>
                  </div>
                ) : null,
              )}
              <dt className="text-[#6B7280]">Due</dt>
              <dd>{money(open.amount_due_cents)}</dd>
            </dl>
            <div className="flex flex-col gap-2 pt-2">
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
                Copy invite link
              </button>
              <a className={btnSecondary} href={appHref(`/i/${open.token}`)} target="_blank" rel="noreferrer">
                Open their invite ↗
              </a>
              {open.rsvp === "yes" && open.payment_status === "unpaid" && (
                <button className={btnPrimary} onClick={() => { onCash(open); setOpen(null); }}>
                  Mark cash paid
                </button>
              )}
            </div>
          </div>
        )}
      </Sheet>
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

  return (
    <Sheet open={open} onClose={() => { setResult(null); onClose(); }} labelledBy="add-h" className="bg-white text-[#111827]">
      <h2 id="add-h" className="text-xl font-semibold">
        Add guests
      </h2>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#F3F4F6] p-1" role="tablist">
        {(["one", "paste", "csv"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`min-h-10 rounded-lg text-sm font-medium ${mode === m ? "bg-white shadow-sm" : ""}`}>
            {m === "one" ? "One by one" : m === "paste" ? "Paste" : "CSV"}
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
              <textarea className={`${inputCls} min-h-36 py-2 font-mono text-sm`} value={paste} onChange={(e) => setPaste(e.target.value)} />
            </Label>
            <button className={`${btnPrimary} w-full`} disabled={busy || !paste.trim()} onClick={() => submit(parseLines(paste))}>
              {busy ? "Adding…" : `Add ${parseLines(paste).length || ""} guests`}
            </button>
          </>
        )}
        {mode === "csv" && (
          <Label text="CSV file (Name, email, phone, group)">
            <input type="file" accept=".csv,text/csv" className="block min-h-11 w-full text-sm" onChange={async (e) => { const f = e.target.files?.[0]; if (f) submit(parseLines(await f.text())); }} />
          </Label>
        )}
        {result && <p role="status" className="rounded-lg bg-[#F0FDF4] p-3 text-sm text-[#14532D]">{result}</p>}
      </div>
    </Sheet>
  );
}
