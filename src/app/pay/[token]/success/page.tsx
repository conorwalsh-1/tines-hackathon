"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useParams } from "@/lib/params";
import { Suspense, useEffect, useRef, useState } from "react";
import type { InviteView } from "@/contracts/types";
import { themeCopy } from "@/design/copy";
import { guestApi } from "@/lib/api";
import { downloadCalendar } from "@/lib/download";
import { money } from "@/lib/format";
import { ThemeArt, themeVars } from "@/components/invite/theme";
import { useToast } from "@/components/ui/Toast";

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
  const head = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    guestApi("get_invite", { token }).then((r) => r.ok && setView(r.data));
  }, [token]);
  useEffect(() => head.current?.focus(), [view]);

  const theme = view?.event.theme ?? "christmas";
  const amount = Number(q.get("a") ?? 0);
  const names = (q.get("n") ?? "").split(",").filter(Boolean);
  const already = q.get("already") === "1";
  const namesText = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];

  return (
    <div style={themeVars(theme)} className="themed min-h-dvh">
      <main className="mx-auto max-w-md pb-10 text-center">
        <ThemeArt theme={theme} className="h-[100px]" />
        <div className="px-6 pt-8" aria-live="polite">
          <div className="t-btn mx-auto grid h-16 w-16 place-items-center !rounded-full text-3xl motion-safe:animate-[pop_200ms_ease-out]" aria-hidden>
            ✓
          </div>
          <h1 ref={head} tabIndex={-1} className="mt-5 text-2xl font-bold focus:outline-none">
            {already ? "Already paid ✓" : themeCopy[theme].paidHeadline}
          </h1>
          {amount > 0 && namesText && (
            <p className="mt-2 text-lg">
              {money(amount)} for {namesText}
            </p>
          )}
          {view?.guest.email && <p className="t-muted mt-1 text-sm">Receipt sent to {view.guest.email}</p>}
          <div className="mt-8 flex flex-col gap-3">
            <Link href={`/i/${token}`} className="t-btn flex min-h-12 items-center justify-center font-semibold">
              Back to my invite
            </Link>
            <button className="t-btn-2 min-h-12 font-medium" onClick={async () => !(await downloadCalendar(token)) && toast("Couldn't get the calendar file. Try again", { tone: "error" })}>
              📅 Add to calendar
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
