"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useParams } from "@/lib/params";
import { Suspense, useEffect, useRef, useState } from "react";
import { CalendarPlus, CreditCard, MapPin, Mail, BellRing } from "lucide-react";
import type { InviteView, Theme } from "@/contracts/types";
import { themeCopy } from "@/design/copy";
import { themes } from "@/design/tokens";
import { guestApi } from "@/lib/api";
import { downloadCalendar } from "@/lib/download";
import { money, when } from "@/lib/format";
import { ThemeArt, themeVars } from "@/components/invite/theme";
import { useToast } from "@/components/ui/Toast";

const isTheme = (v: string | null): v is Theme => !!v && v in themes;

export default function SuccessPage() {
  return (
    <Suspense>
      <Success />
    </Suspense>
  );
}

function Success() {
  const { token } = useParams<{ token: string }>();
  const q = useSearchParams();
  const toast = useToast();
  const [view, setView] = useState<InviteView | null>(null);
  const [loaded, setLoaded] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const burst = useRef(false);

  // Theme comes from the checkout (?t=) so the first paint is already on-theme; the invite confirms it.
  const qTheme = q.get("t");
  const theme: Theme = view?.event.theme ?? (isTheme(qTheme) ? qTheme : "christmas");
  const colors = (themes[theme] ?? themes.christmas).colors;
  const amount = Number(q.get("a") ?? 0);
  const names = (q.get("n") ?? "").split(",").filter(Boolean);
  const l4 = q.get("l4");
  const already = q.get("already") === "1";
  const namesText = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];

  useEffect(() => {
    guestApi("get_invite", { token }).then((r) => {
      if (r.ok) setView(r.data);
      setLoaded(true);
    });
  }, [token]);
  useEffect(() => head.current?.focus(), []);

  useEffect(() => {
    if (already || burst.current) return;
    burst.current = true;
    const t = setTimeout(() => {
      import("canvas-confetti").then((m) =>
        m.default({ particleCount: 70, spread: 70, startVelocity: 35, origin: { y: 0.3 }, colors: [colors.primary, colors.secondary, colors.accent], scalar: 0.85, disableForReducedMotion: true }),
      );
    }, 250); // land with the check, not before it
    return () => clearTimeout(t);
    // fire once, with the theme known at mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [already]);

  const ev = view?.event;

  return (
    <div style={themeVars(theme)} className="themed min-h-dvh">
      <main className="mx-auto grid min-h-dvh max-w-md grid-rows-[auto_1fr]">
        <ThemeArt theme={theme} className="h-[88px]" />
        <div className="grid content-center px-6 py-10 text-center" aria-live="polite">
          <div
            className="mx-auto grid h-20 w-20 place-items-center rounded-full shadow-pop motion-safe:animate-[pop-bounce_400ms_cubic-bezier(.34,1.56,.64,1)_both]"
            style={{ background: colors.primary, color: colors.onPrimary }}
            aria-hidden
          >
            <svg className="check-draw h-10 w-10" viewBox="0 0 24 24">
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <h1 ref={head} tabIndex={-1} className="t-heading mt-6 text-[1.75rem] leading-tight font-bold tracking-tight focus:outline-none motion-safe:animate-[rise_300ms_ease-out_both] motion-safe:[animation-delay:350ms]">
            {already ? "You're already paid up" : themeCopy[theme].paidHeadline}
          </h1>
          {amount > 0 && namesText && (
            <p className="mt-2 text-lg tabular-nums motion-safe:animate-[rise_300ms_ease-out_both] motion-safe:[animation-delay:420ms]">
              <span className="font-semibold">{money(amount)}</span> for {namesText}
            </p>
          )}

          <section aria-label="Your booking" className="t-surface mt-7 text-left shadow-card ring-1 ring-black/[0.06] motion-safe:animate-[rise_300ms_ease-out_both] motion-safe:[animation-delay:460ms]">
            <div className="px-5 pt-4 pb-3">
              {ev ? (
                <>
                  <p className="text-base font-semibold">See you {when(ev.starts_at, null)}</p>
                  {ev.venue_name && (
                    <p className="t-muted mt-0.5 flex items-center gap-1.5 text-sm">
                      <MapPin size={14} aria-hidden className="shrink-0" /> {ev.venue_name}
                    </p>
                  )}
                </>
              ) : loaded ? (
                <p className="text-base font-semibold">See you there</p>
              ) : (
                <div className="space-y-2" aria-busy="true">
                  <div className="skeleton h-5 w-3/4" />
                  <div className="skeleton h-4 w-1/2" />
                </div>
              )}
            </div>
            <div className="mx-4 border-t-2 border-dashed opacity-25" style={{ borderColor: "var(--t-muted)" }} aria-hidden />
            <ul className="t-muted space-y-2 px-5 pt-3 pb-4 text-sm">
              {l4 && (
                <li className="flex items-center gap-2">
                  <CreditCard size={15} aria-hidden className="shrink-0" /> Paid with <span className="tabular-nums">•••• {l4}</span>
                </li>
              )}
              {view?.guest.email ? (
                <li className="flex items-center gap-2">
                  <Mail size={15} aria-hidden className="shrink-0" /> <span className="truncate">Receipt sent to {view.guest.email}</span>
                </li>
              ) : (
                !loaded && <li className="skeleton h-4 w-2/3" />
              )}
              <li className="flex items-center gap-2">
                <BellRing size={15} aria-hidden className="shrink-0" /> {themeCopy[theme].nextLine.going}
              </li>
            </ul>
          </section>

          <div className="mt-6 flex flex-col gap-3 motion-safe:animate-[rise_300ms_ease-out_both] motion-safe:[animation-delay:500ms]">
            <Link href={`/i/${token}?just=paid`} className="t-btn flex min-h-12 items-center justify-center font-semibold">
              Back to my invite
            </Link>
            <button
              className="t-btn-2 flex min-h-12 items-center justify-center gap-2 font-medium"
              onClick={async () => !(await downloadCalendar(token)) && toast("Couldn't get the calendar file. Try again", { tone: "error" })}
            >
              <CalendarPlus size={18} aria-hidden /> Add to calendar
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
