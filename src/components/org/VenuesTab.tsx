"use client";
import { useEffect, useMemo, useState } from "react";
import type { Budget, Event, VenueSuggestion } from "@/contracts/types";
import { orgApi, usePoll } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { ArrowUpRight, Check, MapPin, Search, Sparkles, Star, Vote } from "lucide-react";
import { btnPrimary, btnRow, btnSecondary, card, ConfirmSheet, Empty, ErrorCard, h2Cls, inputCls, Label, overline, Pill, Spinner } from "./ui";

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
      <form onSubmit={find} className={`${card} space-y-4 p-4`}>
        <h2 className={h2Cls}>Find a venue</h2>
        <div className="grid grid-cols-[2fr_1fr] gap-3">
          <Label text="Area"><input className={inputCls} value={area} onChange={(e) => setArea(e.target.value)} required /></Label>
          <Label text="People"><input className={`${inputCls} tabular-nums`} inputMode="numeric" value={people} onChange={(e) => setPeople(e.target.value.replace(/\D/g, ""))} /></Label>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-medium text-ink">Budget</legend>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-subtle p-1">
            {BUDGETS.map((b) => (
              <button
                type="button"
                key={b}
                aria-pressed={budget === b}
                onClick={() => setBudget(b)}
                className={`min-h-11 rounded-md text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${budget === b ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink"}`}
              >
                {b}
              </button>
            ))}
          </div>
        </fieldset>
        <Label text="Anything else?"><input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="quiet room, near the train" /></Label>
        <button className={`${btnPrimary} w-full`} disabled={!!search}>
          {search ? <><Spinner />Searching…</> : <><Search size={18} strokeWidth={2} aria-hidden />Find venues</>}
        </button>
      </form>

      {search && (
        <div className="space-y-3" aria-live="polite" aria-busy="true">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Spinner />
            Searching Google Places and ranking with AI… usually 15–30s
          </p>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`${card} space-y-3 p-4`} aria-hidden>
              <div className="flex items-center gap-3">
                <div className="skeleton size-7 rounded-full" />
                <div className="skeleton h-4 w-1/2" />
              </div>
              <div className="skeleton h-3 w-2/3" />
              <div className="skeleton h-10 w-full" />
            </div>
          ))}
        </div>
      )}
      {failed && <ErrorCard text="Couldn't reach Google Places." retry={() => find()} />}
      {results && !results.length && <Empty icon={MapPin}>No venues found. Try a wider area.</Empty>}
      {results && results.length > 0 && (
        <>
          <p className={`${overline} flex items-center gap-1.5 pt-2`}>
            <Sparkles size={12} strokeWidth={2.25} aria-hidden />
            Ranked by AI for your group
          </p>
          <ol className="space-y-3">
            {results.map((v, i) => {
              const current = v.name === event.venue_name;
              return (
                <li key={v.suggestion_id} className={`${card} p-4 animate-[rise_240ms_ease-out_both] ${current ? "ring-ok/40" : ""}`} style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="flex items-start gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-subtle text-sm font-semibold text-muted-strong tabular-nums" aria-label={`Rank ${v.rank}`}>
                      {v.rank}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">{v.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                        {v.rating != null && (
                          <span className="inline-flex items-center gap-1">
                            <Star size={14} strokeWidth={2} className="fill-[#F59E0B] text-[#F59E0B]" aria-hidden />
                            <span className="font-medium text-ink tabular-nums">{v.rating.toFixed(1)}</span>
                            <span className="sr-only">stars</span>
                            {v.rating_count != null && <span className="text-muted tabular-nums">({v.rating_count.toLocaleString("en-IE")})</span>}
                          </span>
                        )}
                        {v.price_level && <Pill>{v.price_level}</Pill>}
                      </div>
                      <p className="mt-1 flex items-start gap-1 text-sm text-muted">
                        <MapPin size={14} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden />
                        {v.address}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-2">{v.ai_reason}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-line-soft pt-3">
                    <a className={btnRow} href={v.maps_url} target="_blank" rel="noreferrer" aria-label={`${v.name} on Google Maps`}>
                      Maps
                      <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
                    </a>
                    {current ? (
                      <Pill tone="ok" className="min-h-9 px-3 text-sm">
                        <Check size={14} strokeWidth={2.5} aria-hidden />
                        Current venue
                      </Pill>
                    ) : (
                      <button className={btnPrimary} onClick={() => setPick(v)}>Set venue</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <button className={`${btnSecondary} w-full`} onClick={() => onAddToPoll(results)}>
            <Vote size={18} strokeWidth={2} aria-hidden />
            Put the top venues to a vote
          </button>
        </>
      )}

      <ConfirmSheet
        open={!!pick}
        onClose={() => setPick(null)}
        busy={busy}
        title="Tell guests about the change?"
        body={
          <>
            <p className="flex items-start gap-2 rounded-2xl rounded-bl-sm bg-subtle p-3 text-sm text-ink">
              <MapPin size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-muted" aria-hidden />
              <span>New venue: {pick?.name}, {pick?.address}</span>
            </p>
            <p className="mt-2">Goes to {goingOrMaybe} guests who are going or maybe.</p>
          </>
        }
        confirm={`Save and notify ${goingOrMaybe}`}
        onConfirm={setVenue}
      />
    </div>
  );
}
