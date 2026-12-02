"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useParams } from "@/lib/params";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, Check, CreditCard, Lock } from "lucide-react";
import type { GuestActions, InviteView, StripeCheckoutCompleted } from "@/contracts/types";
import { themes } from "@/design/tokens";
import { guestApi } from "@/lib/api";
import { moneyExact } from "@/lib/format";
import { Spinner, card as cardCls } from "@/components/org/ui";

type Session = GuestActions["start_payment"]["out"];

const firstNames = (names: string[]) => {
  const f = names.map((n) => n.split(" ")[0]);
  return f.length > 1 ? `${f.slice(0, -1).join(", ")} and ${f.at(-1)}` : (f[0] ?? "");
};

const field =
  "min-h-12 w-full border border-line-strong bg-white px-3 text-[16px] text-ink outline-none transition-[border-color,box-shadow] duration-150 focus-visible:relative focus-visible:z-10 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:bg-subtle";

export default function PayPage() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}

function Checkout() {
  const { token } = useParams<{ token: string }>();
  const sid = useSearchParams().get("s") ?? "";
  const router = useRouter();
  const [view, setView] = useState<InviteView | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loadErr, setLoadErr] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [expired, setExpired] = useState(!sid);
  const [card, setCard] = useState({ email: "", number: "4242 4242 4242 4242", exp: "12 / 34", cvc: "123", name: "" });

  useEffect(() => {
    (async () => {
      const r = await guestApi("get_invite", { token });
      if (!r.ok) return setLoadErr(r.status);
      setView(r.data);
      let s: Session | null = null;
      try {
        s = JSON.parse(sessionStorage.getItem(`pay_${sid}`) ?? "null");
      } catch {}
      // Opened directly (e.g. from an email pay_url): fall back to the guest's own amount.
      setSession(s ?? { payment_session_id: sid, amount_cents: r.data.guest.amount_due_cents, covers: [{ guest_id: r.data.guest.guest_id, name: r.data.guest.name }], pay_url: "" });
      setCard((c) => ({ ...c, email: r.data.guest.email ?? "", name: r.data.guest.name }));
    })();
  }, [token, sid]);

  const goSuccess = (already = false) => {
    const l4 = card.number.replace(/\D/g, "").slice(-4);
    const q = new URLSearchParams({
      a: String(session!.amount_cents),
      n: session!.covers.map((c) => c.name.split(" ")[0]).join(","),
      ...(l4.length === 4 ? { l4 } : {}),
      ...(view ? { t: view.event.theme } : {}),
      ...(already ? { already: "1" } : {}),
    });
    router.push(`/pay/${token}/success?${q}`);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!session || busy || done) return;
    setBusy(true);
    setErr(null);
    const event: StripeCheckoutCompleted = {
      type: "checkout.session.completed",
      data: { object: { id: sid, client_reference_id: token, amount_total: session.amount_cents, currency: "eur", metadata: { covered_guest_ids: session.covers.map((c) => c.guest_id).join(",") } } },
    };
    const [r] = await Promise.all([guestApi("complete_payment", { token, payment_session_id: sid, event }), new Promise((res) => setTimeout(res, 600))]);
    if (r.ok) {
      // Brief "Paid" confirmation on the button before moving on.
      setBusy(false);
      setDone(true);
      setTimeout(() => goSuccess(), 500);
      return;
    }
    if (r.status === 409) return goSuccess(true);
    setBusy(false);
    if (r.status === 404) setExpired(true);
    else setErr("Payment didn't go through. Try again.");
  }

  const t = view ? (themes[view.event.theme] ?? themes.christmas) : null;
  const locked = busy || done;

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <div className="bg-warn py-1 text-center text-[11px] font-bold tracking-[0.2em] text-white uppercase">Test mode</div>
      <main className="mx-auto max-w-md px-5 pt-3 pb-10">
        <Link href={`/i/${token}`} className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium text-muted-strong transition-colors hover:text-ink">
          <ArrowLeft size={16} aria-hidden /> Back to invite
        </Link>
        {loadErr ? (
          <Msg title={loadErr === 404 ? "This payment link doesn't work." : "We couldn't load this payment."} token={token} retry={loadErr !== 404} />
        ) : expired ? (
          <Msg title="This payment link has expired." token={token} />
        ) : !view || !session || !t ? (
          <div className="mt-4 space-y-3" aria-busy="true">
            <div className="skeleton h-4 w-40" />
            <div className="skeleton h-10 w-36" />
            <div className="skeleton h-4 w-28" />
            <div className="skeleton mt-6 h-80 w-full" />
          </div>
        ) : (
          <>
            <header className="mt-3 motion-safe:animate-[fade_200ms_ease-out_both]">
              <p className="flex items-center gap-2 text-sm font-medium text-muted-strong">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.colors.primary }} aria-hidden />
                <span className="truncate">{view.event.title}</span>
              </p>
              <h1 className="mt-1 text-[2.25rem] leading-tight font-semibold tracking-tight tabular-nums">
                <span className="sr-only">Pay </span>
                {moneyExact(session.amount_cents)}
              </h1>
              <p className="text-sm text-muted">For {firstNames(session.covers.map((c) => c.name))}</p>
            </header>

            <form onSubmit={submit} className={`${cardCls} mt-6 space-y-4 p-5`}>
              <Input label="Email" type="email" autoComplete="email" value={card.email} onChange={(v) => setCard({ ...card, email: v })} disabled={locked} />
              <fieldset disabled={locked}>
                <legend className="mb-1.5 text-sm font-medium text-ink-2">Card information</legend>
                <div className="relative">
                  <CreditCard size={18} className="pointer-events-none absolute top-1/2 left-3 z-20 -translate-y-1/2 text-muted" aria-hidden />
                  <input
                    aria-label="Card number"
                    autoComplete="cc-number"
                    inputMode="numeric"
                    className={`${field} rounded-t-lg pr-16 pl-10 tabular-nums`}
                    value={card.number}
                    onChange={(e) => setCard({ ...card, number: e.target.value })}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 z-20 -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-muted-strong italic" aria-hidden>
                    VISA
                  </span>
                </div>
                <div className="grid grid-cols-2">
                  <input aria-label="Expiry (MM / YY)" autoComplete="cc-exp" placeholder="MM / YY" className={`${field} -mt-px rounded-bl-lg tabular-nums`} value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} />
                  <input aria-label="CVC" autoComplete="cc-csc" inputMode="numeric" placeholder="CVC" className={`${field} -mt-px -ml-px rounded-br-lg tabular-nums`} value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} />
                </div>
              </fieldset>
              <Input label="Name on card" autoComplete="cc-name" value={card.name} onChange={(v) => setCard({ ...card, name: v })} disabled={locked} />
              {err && (
                <p role="alert" className="rounded-lg bg-danger-bg p-3 text-sm font-medium text-danger">
                  {err}
                </p>
              )}
              <button
                className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-lg font-semibold transition-[transform,background-color,filter] duration-200 hover:brightness-110 active:scale-[0.98] disabled:cursor-default ${done ? "bg-ok text-white" : ""}`}
                style={done ? undefined : { background: t.colors.primary, color: t.colors.onPrimary }}
                disabled={locked}
                aria-busy={busy}
              >
                {done ? (
                  <>
                    <Check size={20} strokeWidth={3} className="motion-safe:animate-[pop-bounce_350ms_cubic-bezier(.34,1.56,.64,1)_both]" aria-hidden />
                    Paid
                  </>
                ) : busy ? (
                  <>
                    <Spinner />
                    Processing…
                  </>
                ) : (
                  `Pay ${moneyExact(session.amount_cents)}`
                )}
              </button>
              <p className="sr-only" aria-live="polite">
                {done ? "Payment complete" : busy ? "Processing payment" : ""}
              </p>
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
                <Lock size={12} aria-hidden /> Test payment · no real money moves
              </p>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

function Input({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>
      <input className={`${field} rounded-lg`} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  );
}

function Msg({ title, token, retry }: { title: string; token: string; retry?: boolean }) {
  return (
    <div className="mt-10 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="mt-4 flex justify-center gap-3">
        {retry && (
          <button className="min-h-12 rounded-lg bg-white px-5 font-semibold ring-1 ring-line-strong active:scale-[0.98]" onClick={() => location.reload()}>
            Try again
          </button>
        )}
        <Link href={`/i/${token}`} className="inline-flex min-h-12 items-center rounded-lg bg-primary px-5 font-semibold text-white active:scale-[0.98]">
          Back to invite
        </Link>
      </div>
    </div>
  );
}
