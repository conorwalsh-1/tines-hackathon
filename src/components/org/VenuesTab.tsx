"use client";
import { useEffect, useMemo, useState } from "react";
import type { Budget, Event, VenueSuggestion } from "@/contracts/types";
import { orgApi, usePoll } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { btnPrimary, btnSecondary, card, ConfirmSheet, Empty, ErrorCard, inputCls, Label } from "./ui";

const BUDGETS: Budget[] = ["€", "€€", "€€€", "€€€€"];

export function VenuesTab({ event, headcount, goingOrMaybe, onChanged, onAddToPoll }: { event: Event; headcount: number; goingOrMaybe: number; onChanged: () => void; onAddToPoll: (s: VenueSuggestion[]) => void }) {
  const toast = useToast();
  const [area, setArea] = useState(event.area || "");
  const [people, setPeople] = useState(String(event.capacity ?? Math.max(headcount, 10)));
  const [budget, setBudget] = useState<Budget>("€€");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState<string | null>(null);
  const [results, setResults] = useState<VenueSuggestion[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pick, setPick] = useState<VenueSuggestion | null>(null);
  const [busy, setBusy] = useState(false);

  const fn = useMemo(() => (search ? () => orgApi("venue_results", { search_id: search }) : null), [search]);
  const polled = usePoll(fn, { until: (d) => d.status !== "pending" });
  useEffect(() => {
    if (!polled) return;
    if (!polled.ok || polled.data.status === "failed") {
      setSearch(null);
      setFailed(true);
    } else if (polled.data.status === "done") {
      setSearch(null);
      setResults([...polled.data.suggestions].sort((a, b) => a.rank - b.rank));
    }
  }, [polled]);

  async function find(e?: React.FormEvent) {
    e?.preventDefault();
    setFailed(false);
    setResults(null);
    const r = await orgApi("venue_search", { event_id: event.event_id, area, headcount: Number(people) || headcount, budget, ...(notes ? { notes } : {}) });
    if (!r.ok) return setFailed(true);
    setSearch(r.data.search_id);
  }

  async function setVenue() {
    if (!pick) return;
    setBusy(true);
    const r = await orgApi("set_venue", { event_id: event.event_id, suggestion_id: pick.suggestion_id });
    setBusy(false);
    setPick(null);
    if (!r.ok) return toast("Didn't save. Try again", { tone: "error" });
    toast(r.data.broadcast ? `✓ Venue updated · ${goingOrMaybe} guests told` : "✓ Venue updated");
    onChanged();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={find} className={`${card} space-y-3 p-4`}>
        <h2 className="text-lg font-semibold">Find a venue</h2>
        <div className="grid grid-cols-[2fr_1fr] gap-3">
          <Label text="Area"><input className={inputCls} value={area} onChange={(e) => setArea(e.target.value)} required /></Label>
          <Label text="People"><input className={inputCls} inputMode="numeric" value={people} onChange={(e) => setPeople(e.target.value.replace(/\D/g, ""))} /></Label>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Budget</legend>
          <div className="flex gap-2">
            {BUDGETS.map((b) => (
              <button type="button" key={b} aria-pressed={budget === b} onClick={() => setBudget(b)} className={`min-h-11 flex-1 rounded-lg border font-semibold ${budget === b ? "border-[#1F2937] bg-[#1F2937] text-white" : "border-[#E5E7EB] bg-white"}`}>
                {b}
              </button>
            ))}
          </div>
        </fieldset>
        <Label text="Anything else?"><input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="quiet room, near the train" /></Label>
        <button className={`${btnPrimary} w-full`} disabled={!!search}>{search ? "Searching…" : "Find venues"}</button>
      </form>

      {search && (
        <div className="space-y-3" aria-live="polite">
          <p className="text-sm text-[#6B7280]">Searching Google Places and ranking with AI… usually 15–30s</p>
          {Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton h-32" />)}
        </div>
      )}
      {failed && <ErrorCard text="Couldn't reach Google Places." retry={() => find()} />}
      {results && !results.length && <Empty>No venues found. Try a wider area.</Empty>}
      {results && results.length > 0 && (
        <>
          <ol className="space-y-3">
            {results.map((v) => {
              const current = v.name === event.venue_name;
              return (
                <li key={v.suggestion_id} className={`${card} p-4`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">
                      <span className="mr-2 text-[#6B7280]">{v.rank}</span>
                      {v.name}
                    </p>
                    <p className="shrink-0 text-sm text-[#374151]">
                      {v.rating != null && <>★ {v.rating.toFixed(1)}{v.rating_count != null && ` (${v.rating_count.toLocaleString("en-IE")})`}</>}
                      {v.price_level && ` · ${v.price_level}`}
                    </p>
                  </div>
                  <p className="text-sm text-[#6B7280]">{v.address}</p>
                  <p className="mt-2 rounded-lg bg-[#F9FAFB] p-2 text-sm">
                    “{v.ai_reason}” <span className="text-xs font-semibold text-[#6B7280]">✨ AI</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a className={btnSecondary} href={v.maps_url} target="_blank" rel="noreferrer">Maps ↗</a>
                    {current ? <span className="inline-flex min-h-11 items-center rounded-xl bg-[#F0FDF4] px-4 font-semibold text-[#15803D]">✓ Current venue</span> : <button className={btnPrimary} onClick={() => setPick(v)}>Set venue</button>}
                  </div>
                </li>
              );
            })}
          </ol>
          <button className={`${btnSecondary} w-full`} onClick={() => onAddToPoll(results)}>Put the top venues to a vote</button>
        </>
      )}

      <ConfirmSheet
        open={!!pick}
        onClose={() => setPick(null)}
        busy={busy}
        title="Tell guests about the change?"
        body={
          <>
            <p className="rounded-2xl rounded-bl-sm bg-[#F3F4F6] p-3 text-sm">📍 New venue: {pick?.name}, {pick?.address}</p>
            <p className="mt-2">Goes to {goingOrMaybe} guests who are going or maybe.</p>
          </>
        }
        confirm={`Save and notify ${goingOrMaybe}`}
        onConfirm={setVenue}
      />
    </div>
  );
}
