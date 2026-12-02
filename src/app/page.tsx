"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Send, Wallet } from "lucide-react";
import { brand, themes } from "@/design/tokens";
import { themeCopy } from "@/design/copy";
import { useDemoLogin } from "@/lib/useDemoLogin";
import { btnPrimary, overline, Pill, Spinner } from "@/components/org/ui";
import { PhonePreview, type Form } from "@/components/org/EventWizard";
import { themeVars, ThemeArt } from "@/components/invite/theme";
import type { Theme } from "@/contracts/types";

const THEMES = Object.keys(themes) as Theme[];

const SAMPLE_TITLE: Record<Theme, string> = { christmas: "Team Christmas Party", black_tie: "Winter Gala", wedding: "Aoife & Cian's Wedding", birthday: "Niamh's 30th" };
const sample = (theme: Theme): Form => ({
  title: SAMPLE_TITLE[theme], date: "2026-12-19", start: "19:30", end: "23:30", venue_name: "The Locke Bar", venue_address: "3 George's Quay, Limerick", area: "Limerick",
  price: "25", deadline: "2026-12-13", description: "Dinner, drinks and a few terrible cracker jokes. €25 covers food and the first round.", capacity: "",
  show_guest_list: true, theme, questions: [],
});

const STEPS = [
  { icon: CalendarDays, title: "Create", text: "Pick a theme, set a price." },
  { icon: Send, title: "Share", text: "Everyone gets their own link." },
  { icon: Wallet, title: "Get paid", text: "See who's in and who's paid." },
];

export default function Landing() {
  const demo = useDemoLogin();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % THEMES.length), 4000);
    return () => clearInterval(t);
  }, [paused]);
  const form = sample(THEMES[i]);

  return (
    <main className="relative mx-auto max-w-5xl overflow-x-clip px-5 pt-8 pb-12 text-ink lg:pt-12">
      <div aria-hidden className="bg-dots pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px]" />
      <p className="text-lg font-semibold tracking-tight">{brand.name}</p>

      <section className="mt-10 lg:mt-14 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-12">
        <div>
          <h1 className="text-5xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance lg:text-6xl gradient-text">{brand.tagline}</h1>
          <p className="mt-5 max-w-md text-lg text-muted-strong">
            {brand.sub} No more chasing 30 people on WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button className={`${btnPrimary} shine min-h-12 px-6 text-base`} onClick={demo.go} disabled={demo.busy}>
              {demo.busy ? (
                <>
                  <Spinner />
                  Opening the demo…
                </>
              ) : (
                <>
                  Try the live demo
                  <ArrowRight size={18} aria-hidden />
                </>
              )}
            </button>
            <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-medium text-muted-strong transition-colors hover:text-ink">
              Log in
            </Link>
          </div>
        </div>

        <div className="relative mx-auto mt-12 w-fit lg:mt-0">
          <div aria-hidden className="glow-blob -top-6 -right-10 h-56 w-56 bg-[#8B1E2D]" />
          <div aria-hidden className="glow-blob bottom-0 -left-12 h-56 w-56 bg-[#15803D]" />
          <div className="rotate-[-3deg]">
            <div className="lg:hidden">
              <PhonePreview f={form} scale={0.78} />
            </div>
            <div className="hidden lg:block">
              <PhonePreview f={form} />
            </div>
          </div>
          <div className="absolute bottom-12 -left-6 rounded-card bg-white/90 p-4 shadow-pop ring-1 ring-black/5 backdrop-blur-md motion-safe:animate-[rise_400ms_ease-out_400ms_both]" aria-hidden>
            <p className="text-xs font-medium text-muted">Collected</p>
            <p className="mt-0.5 text-3xl font-semibold tracking-tight tabular-nums">€125</p>
            <Pill tone="ok" className="mt-2">+€25 just now</Pill>
          </div>
        </div>
      </section>

      <section className="paper group-panel mx-auto mt-20 max-w-4xl" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} aria-label="Invite themes">
        <p className={overline}>Pick a vibe</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEMES.map((t, n) => (
            <button
              key={t}
              onClick={() => setI(n)}
              style={themeVars(t)}
              className={`themed min-w-0 overflow-hidden rounded-2xl text-left transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${n === i ? "shadow-pop ring-2 ring-primary ring-offset-2" : "ring-1 ring-black/10"}`}
              aria-pressed={n === i}
            >
              <ThemeArt theme={t} className="h-20" />
              <div className="p-3">
                <p className="t-muted truncate text-xs">{themeCopy[t].kicker}</p>
                <p className="t-heading text-lg font-bold">
                  {themes[t].emoji} {themes[t].label}
                </p>
                <span className="t-btn mt-2 inline-block px-3 py-1 text-xs font-semibold">{themeCopy[t].yes}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="paper group-panel mx-auto mt-8 grid max-w-4xl gap-8 sm:grid-cols-3" aria-label="How it works">
        {STEPS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-subtle text-ink-2" aria-hidden>
              <Icon size={18} />
            </span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-muted-strong">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <p className="mt-16 border-t border-line pt-6 text-sm text-muted">Free for free events · 3% + €0.30 per paid ticket</p>
    </main>
  );
}
