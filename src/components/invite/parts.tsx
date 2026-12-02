"use client";
import { useState } from "react";
import type { Guest, InviteView, Poll } from "@/contracts/types";
import { brand } from "@/design/tokens";
import { themeCopy } from "@/design/copy";
import { day, mapsUrl, money, when } from "@/lib/format";
import { ThemeArt } from "./theme";

type Ev = InviteView["event"];

export function EventHeader({ event, organiser, highlight }: { event: Ev; organiser: string; highlight?: boolean }) {
  const copy = themeCopy[event.theme];
  return (
    <header>
      <ThemeArt theme={event.theme} className="h-[130px] sm:h-[180px]" />
      <div className="px-5 pt-5">
        <p className="t-muted text-sm">{copy.kicker}</p>
        <h1 className="t-heading mt-1 text-[32px] leading-tight font-bold">{event.title}</h1>
        <p className="t-muted mt-1 text-sm">from {organiser}</p>
        <ul className={`mt-4 space-y-2 rounded-xl text-[15px] transition-[outline] ${highlight ? "outline-2 outline-offset-4 outline-[var(--t-accent)]" : "outline-0"}`}>
          <li className="flex gap-3">
            <span aria-hidden>📅</span>
            <span>{when(event.starts_at, event.ends_at)}</span>
          </li>
          <li className="flex gap-3">
            <span aria-hidden>📍</span>
            <span>
              <a className="t-link font-semibold underline underline-offset-2" href={mapsUrl(event.venue_name, event.venue_address, event.venue_maps_url)} target="_blank" rel="noreferrer">
                {event.venue_name} <span aria-hidden>↗</span>
                <span className="sr-only">(opens maps)</span>
              </a>
              <br />
              <span className="t-muted">{event.venue_address}</span>
            </span>
          </li>
          <li className="flex gap-3">
            <span aria-hidden>💶</span>
            <span>{event.price_cents ? `${money(event.price_cents)} per person` : "Free"}</span>
          </li>
          <li className="flex gap-3">
            <span aria-hidden>⏰</span>
            <span>Reply by {day(event.rsvp_deadline)}</span>
          </li>
        </ul>
      </div>
    </header>
  );
}

export function RsvpButtons({ event, guest, onPick, disabledReason, full, busy }: { event: Ev; guest: Guest; onPick: (r: "yes" | "maybe" | "no") => void; disabledReason?: string; full?: boolean; busy?: boolean }) {
  const copy = themeCopy[event.theme];
  const first = guest.name.split(" ")[0];
  const dis = !!disabledReason || busy;
  const label = (s: string) => s.replace(/\p{Extended_Pictographic}/gu, "").trim();
  return (
    <section className="px-5" aria-labelledby="rsvp-q">
      <h2 id="rsvp-q" className="text-xl font-semibold">
        {copy.rsvpQuestion(first)}
      </h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="t-btn col-span-2 min-h-14 text-lg font-semibold disabled:opacity-50" disabled={dis || full} aria-label={full ? "Event is full" : label(copy.yes)} onClick={() => onPick("yes")}>
          {full ? "Event is full" : copy.yes}
        </button>
        <button className="t-btn-2 min-h-12 font-medium disabled:opacity-50" disabled={dis} onClick={() => onPick("maybe")}>
          {copy.maybe}
        </button>
        <button className="t-btn-2 min-h-12 font-medium disabled:opacity-50" disabled={dis} onClick={() => onPick("no")}>
          {copy.no}
        </button>
      </div>
      {disabledReason && <p className="t-muted mt-3 text-sm">{disabledReason}</p>}
    </section>
  );
}

export function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  const long = text.length > 160;
  return (
    <section className="px-5">
      <p className={`whitespace-pre-line ${!open && long ? "line-clamp-3" : ""}`}>{text}</p>
      {long && (
        <button className="t-link mt-1 min-h-11 text-sm font-semibold" onClick={() => setOpen(!open)}>
          {open ? "Less" : "More"}
        </button>
      )}
    </section>
  );
}

export function PollCard({ poll, onToggle, readOnly, hint = "Tap all that work for you" }: { poll: Poll; onToggle?: (optionId: string) => void; readOnly?: boolean; hint?: string }) {
  const max = Math.max(1, ...Object.values(poll.counts));
  const mine = new Set(poll.my_votes ?? []);
  const closed = poll.status === "closed";
  return (
    <section className="t-surface mx-5 p-4 shadow-sm" aria-labelledby={`poll-${poll.poll_id}`}>
      <h2 id={`poll-${poll.poll_id}`} className="font-semibold">
        <span aria-hidden>🗳 </span>
        {poll.question}
      </h2>
      <div className="mt-3 space-y-2">
        {poll.options.map((o) => {
          const n = poll.counts[o.option_id] ?? 0;
          const on = mine.has(o.option_id);
          const winner = closed && poll.winner_option_id === o.option_id;
          return (
            <button
              key={o.option_id}
              aria-pressed={on}
              disabled={closed || readOnly}
              onClick={() => onToggle?.(o.option_id)}
              className={`relative flex min-h-12 w-full items-center justify-between overflow-hidden rounded-lg border-2 px-3 text-left ${on ? "border-[var(--t-primary)]" : "border-black/10"} disabled:cursor-default`}
            >
              <span className="absolute inset-y-0 left-0 bg-[var(--t-primary)] opacity-10" style={{ width: `${(n / max) * 100}%` }} aria-hidden />
              <span className={`relative ${on ? "font-semibold" : "font-medium"}`}>
                {(on || winner) && <span aria-hidden>✓ </span>}
                {o.label}
                {winner && " · winner"}
              </span>
              <span className="relative tabular-nums">
                {n} <span className="sr-only">votes</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="t-muted mt-2 text-xs">{closed ? "Poll closed" : `${hint}${poll.closes_at ? ` · closes ${day(poll.closes_at)}` : ""}`}</p>
    </section>
  );
}

export function GoingList({ going, theme }: { going: string[] | null; theme?: Ev["theme"] }) {
  if (!going) return null;
  return (
    <section className="px-5">
      <h2 className="font-semibold">{theme ? themeCopy[theme].goingTitle(going.length) : `Who's going (${going.length})`}</h2>
      <p className="t-muted mt-1">{going.length ? going.join(", ") : theme ? themeCopy[theme].goingEmpty : "Be the first!"}</p>
    </section>
  );
}

export function Footer() {
  return <footer className="t-muted pb-10 text-center text-xs">Sent with {brand.name}</footer>;
}
