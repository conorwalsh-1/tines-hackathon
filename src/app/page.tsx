"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { brand, themes } from "@/design/tokens";
import { themeCopy } from "@/design/copy";
import { useDemoLogin } from "@/lib/useDemoLogin";
import { btnPrimary } from "@/components/org/ui";
import { themeVars, ThemeArt } from "@/components/invite/theme";
import type { Theme } from "@/contracts/types";

const THEMES = Object.keys(themes) as Theme[];

export default function Landing() {
  const demo = useDemoLogin();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % THEMES.length), 4000);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 text-[#111827]">
      <p className="text-lg font-bold tracking-tight">{brand.name}</p>
      <h1 className="mt-8 text-4xl leading-tight font-bold sm:text-5xl">{brand.tagline}</h1>
      <p className="mt-3 text-lg text-[#4B5563]">RSVPs, payments and reminders in one link.</p>
      <p className="mt-1 text-[#4B5563]">No more chasing 30 people on WhatsApp.</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button className={`${btnPrimary} min-h-12 px-6 text-lg`} onClick={demo.go} disabled={demo.busy}>
          {demo.busy ? "Opening the demo…" : "Try the demo"}
        </button>
        <Link href="/login" className="min-h-11 py-3 font-semibold underline underline-offset-4">
          Log in with email
        </Link>
      </div>

      <section className="mt-10" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} aria-label="Invite themes">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEMES.map((t, n) => (
            <button
              key={t}
              onClick={() => setI(n)}
              style={themeVars(t)}
              className={`themed overflow-hidden rounded-2xl border-2 text-left transition ${n === i ? "border-[#1F2937] shadow-lg motion-safe:scale-[1.02]" : "border-transparent"}`}
              aria-pressed={n === i}
            >
              <ThemeArt theme={t} className="h-20" />
              <div className="p-3">
                <p className="t-muted text-xs">{themeCopy[t].kicker.slice(0, 24)}{themeCopy[t].kicker.length > 24 ? "…" : ""}</p>
                <p className="t-heading text-lg font-bold">
                  {themes[t].emoji} {themes[t].label}
                </p>
                <span className="t-btn mt-2 inline-block px-3 py-1 text-xs font-semibold">{themeCopy[t].yes}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-3 sm:grid-cols-3">
        {[["1", "Create", "Pick a theme, set a price."], ["2", "Share", "Everyone gets their own link."], ["3", "Get paid", "Track who's in and who's paid."]].map(([n, t, d]) => (
          <div key={n} className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-sm font-semibold text-[#6B7280]">{n}</p>
            <p className="font-semibold">{t}</p>
            <p className="text-sm text-[#4B5563]">{d}</p>
          </div>
        ))}
      </section>
      <p className="mt-8 text-sm text-[#4B5563]">Free for free events · 3% + €0.30 per paid ticket</p>
    </main>
  );
}
