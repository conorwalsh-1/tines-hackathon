"use client";
import { useEffect, useRef, useState } from "react";
import { Calendar, Clock, MapPin, Ticket, type LucideIcon } from "lucide-react";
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
      <ThemeArt theme={event.theme} className="art-alive h-[130px] sm:h-[180px]" />
      <div className="px-5 pt-5">
        <p className="t-muted text-sm">{copy.kicker}</p>
        <h1 className="t-heading mt-1 text-[32px] leading-tight font-bold">{event.title}</h1>
        <p className="t-muted mt-1 text-sm">from {organiser}</p>
        <ul className={`mt-4 space-y-2.5 rounded-xl text-base transition-[outline] ${highlight ? "outline-2 outline-offset-4 outline-[var(--t-accent)]" : "outline-0"}`}>
          <Fact icon={Calendar}>{when(event.starts_at, event.ends_at)}</Fact>
          <Fact icon={MapPin}>
            <a className="t-link font-semibold underline underline-offset-2" href={mapsUrl(event.venue_name, event.venue_address, event.venue_maps_url)} target="_blank" rel="noreferrer">
              {event.venue_name} <span aria-hidden>↗</span>
              <span className="sr-only">(opens maps)</span>
            </a>
            <br />
            <span className="t-muted">{event.venue_address}</span>
          </Fact>
          <Fact icon={Ticket}>{event.price_cents ? `${money(event.price_cents)} per person` : "Free"}</Fact>
          <Fact icon={Clock}>Reply by {day(event.rsvp_deadline)}</Fact>
        </ul>
      </div>
    </header>
  );
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <Icon size={18} strokeWidth={1.75} aria-hidden className="mt-[3px] shrink-0 text-[var(--t-muted)]" />
      <span>{children}</span>
    </li>
  );
}

export function RsvpButtons({ event, guest, onPick, disabledReason, full, busy }: { event: Ev; guest: Guest; onPick: (r: "yes" | "maybe" | "no") => void; disabledReason?: string; full?: boolean; busy?: boolean }) {
  const copy = themeCopy[event.theme];
  const first = guest.name.split(" ")[0];
  const [picked, setPicked] = useState<null | "yes" | "maybe">(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const dis = !!disabledReason || busy || picked !== null;
  const label = (s: string) => s.replace(/\p{Extended_Pictographic}/gu, "").trim();
  // Show the tick first, then hand over to the parent (which opens the sheet) so the choice visibly registers.
  const choose = (r: "yes" | "maybe" | "no") => {
    if (r === "no") return onPick(r);
    setPicked(r);
    timers.current.push(
      setTimeout(() => onPick(r), 120),
      setTimeout(() => setPicked(null), 700),
    );
  };
  const tick = (r: "yes" | "maybe", text: string) =>
    picked === r ? (
      <span className="inline-flex items-center gap-1.5 motion-safe:animate-[pop_150ms_ease-out]">
        <span aria-hidden>✓</span>
        {label(text)}
      </span>
    ) : (
      text
    );
  return (
    <section className="px-5" aria-labelledby="rsvp-q">
      <h2 id="rsvp-q" className="text-xl font-semibold">
        {copy.rsvpQuestion(first)}
      </h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="t-btn col-span-2 min-h-14 text-lg font-semibold disabled:opacity-50" disabled={(dis && picked !== "yes") || full} aria-label={full ? "Event is full" : label(copy.yes)} onClick={() => picked === null && choose("yes")}>
          {full ? "Event is full" : tick("yes", copy.yes)}
        </button>
        <button className="t-btn-2 min-h-12 font-medium disabled:opacity-50" disabled={dis && picked !== "maybe"} onClick={() => picked === null && choose("maybe")}>
          {tick("maybe", copy.maybe)}
        </button>
        <button className="t-btn-2 min-h-12 font-medium disabled:opacity-50" disabled={dis} onClick={() => choose("no")}>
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
      <p className="t-muted mt-0.5 text-sm">{closed ? "Poll closed" : `${hint}${poll.closes_at ? ` · closes ${day(poll.closes_at)}` : ""}`}</p>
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
              className={`relative flex min-h-12 w-full items-center justify-between overflow-hidden rounded-lg px-3 text-left transition-colors ${on ? "border-2 border-[var(--t-primary)]" : "border border-black/10"} disabled:cursor-default`}
            >
              <span className="absolute inset-y-0 left-0 bg-[var(--t-primary)] opacity-15 transition-[width] duration-500 ease-out" style={{ width: `${(n / max) * 100}%` }} aria-hidden />
              <span className={`relative ${on ? "font-semibold" : "font-medium"}`}>
                {(on || winner) && <span aria-hidden>✓ </span>}
                {o.label}
                {winner && " · winner"}
              </span>
              <span className="relative font-semibold tabular-nums">
                {n} <span className="sr-only">votes</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const TINTS = ["#FDE2E4", "#E2ECF9", "#E3F4E1", "#FFF1CC", "#EDE4FB", "#FCE7D6"];
const initials = (n: string) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

export function GoingList({ going, theme }: { going: string[] | null; theme?: Ev["theme"] }) {
  if (!going) return null;
  const shown = going.slice(0, 6);
  const extra = going.length - shown.length;
  return (
    <section className="px-5">
      <h2 className="font-semibold">{theme ? themeCopy[theme].goingTitle(going.length) : `Who's going (${going.length})`}</h2>
      {going.length > 0 && (
        <div className="mt-3 flex -space-x-2" aria-hidden>
          {shown.map((n, i) => (
            <span key={`${n}-${i}`} className="grid h-9 w-9 place-items-center rounded-full text-xs font-semibold text-[#1F2937] ring-2 ring-[var(--t-bg)]" style={{ background: TINTS[i % TINTS.length] }} title={n}>
              {initials(n)}
            </span>
          ))}
          {extra > 0 && <span className="grid h-9 w-9 place-items-center rounded-full bg-[#E5E7EB] text-xs font-semibold text-[#1F2937] ring-2 ring-[var(--t-bg)]">+{extra}</span>}
        </div>
      )}
      <p className="t-muted mt-2 text-sm">{going.length ? going.join(", ") : theme ? themeCopy[theme].goingEmpty : "Be the first!"}</p>
    </section>
  );
}

export function Footer() {
  return <footer className="t-muted pb-10 text-center text-sm">Sent with {brand.name}</footer>;
}
