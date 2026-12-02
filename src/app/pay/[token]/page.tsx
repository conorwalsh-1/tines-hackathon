"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useParams } from "@/lib/params";
import { Suspense, useEffect, useState } from "react";
import type { GuestActions, InviteView, StripeCheckoutCompleted } from "@/contracts/types";
import { brand, themes } from "@/design/tokens";
import { guestApi } from "@/lib/api";
import { moneyExact } from "@/lib/format";

type Session = GuestActions["start_payment"]["out"];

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
    const q = new URLSearchParams({ a: String(session!.amount_cents), n: session!.covers.map((c) => c.name.split(" ")[0]).join(","), ...(already ? { already: "1" } : {}) });
    router.push(`/pay/${token}/success?${q}`);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setBusy(true);
    setErr(null);
    const event: StripeCheckoutCompleted = {
      type: "checkout.session.completed",
      data: { object: { id: sid, client_reference_id: token, amount_total: session.amount_cents, currency: "eur", metadata: { covered_guest_ids: session.covers.map((c) => c.guest_id).join(",") } } },
    };
    const [r] = await Promise.all([guestApi("complete_payment", { token, payment_session_id: sid, event }), new Promise((res) => setTimeout(res, 600))]);
    if (r.ok) return goSuccess();
    if (r.status === 409) return goSuccess(true);
    setBusy(false);
    if (r.status === 404) setExpired(true);
    else setErr("Payment didn't go through. Try again.");
  }

  const bar = view ? themes[view.event.theme]?.colors.primary : "#1F2937";

  return (
    <div className="min-h-dvh bg-[#F7F7F8] text-gray-900">
      <div className="h-1" style={{ background: bar }} />
      <div className="bg-[#B45309] py-1.5 text-center text-xs font-bold tracking-widest text-white uppercase">Test mode</div>
      <main className="mx-auto max-w-md p-5">
        <Link href={`/i/${token}`} className="inline-flex min-h-11 items-center text-sm font-medium text-gray-600">
          ← Back to invite
        </Link>
        {loadErr ? (
          <Msg title={loadErr === 404 ? "This payment link doesn't work." : "We couldn't load this payment."} token={token} retry={loadErr !== 404} />
        ) : expired ? (
          <Msg title="This payment link has expired." token={token} />
        ) : !view || !session ? (
          <div className="mt-4 space-y-3" aria-busy="true">
            <div className="skeleton h-5 w-24" />
            <div className="skeleton h-7 w-2/3" />
            <div className="skeleton h-10 w-32" />
            <div className="skeleton h-64 w-full" />
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm font-semibold text-gray-500">{brand.name}</p>
            <h1 className="text-lg font-semibold">{view.event.title}</h1>
            <p className="mt-1 text-[32px] font-bold tabular-nums">{moneyExact(session.amount_cents)}</p>
            <p className="text-sm text-gray-600">Covers: {session.covers.map((c) => c.name).join(", ")}</p>

            <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl bg-white p-5 shadow-sm">
              <Input label="Email" type="email" autoComplete="email" value={card.email} onChange={(v) => setCard({ ...card, email: v })} disabled={busy} />
              <fieldset disabled={busy}>
                <legend className="mb-1 text-sm font-medium">Card information</legend>
                <input aria-label="Card number" autoComplete="cc-number" inputMode="numeric" className="min-h-12 w-full rounded-t-lg border border-gray-300 px-3 tabular-nums" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} />
                <div className="grid grid-cols-2">
                  <input aria-label="Expiry" autoComplete="cc-exp" className="min-h-12 rounded-bl-lg border border-t-0 border-gray-300 px-3" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} />
                  <input aria-label="CVC" autoComplete="cc-csc" inputMode="numeric" className="min-h-12 rounded-br-lg border border-t-0 border-l-0 border-gray-300 px-3" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} />
                </div>
              </fieldset>
              <Input label="Name on card" autoComplete="cc-name" value={card.name} onChange={(v) => setCard({ ...card, name: v })} disabled={busy} />
              {err && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
                  {err}
                </p>
              )}
              <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1F2937] font-semibold text-white disabled:opacity-70" disabled={busy}>
                {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
                {busy ? "Processing…" : `Pay ${moneyExact(session.amount_cents)}`}
              </button>
              <p className="text-center text-xs text-gray-500">🔒 Test payment. No real money moves.</p>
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
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input className="min-h-12 w-full rounded-lg border border-gray-300 px-3" value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  );
}

function Msg({ title, token, retry }: { title: string; token: string; retry?: boolean }) {
  return (
    <div className="mt-10 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="mt-4 flex justify-center gap-3">
        {retry && (
          <button className="min-h-12 rounded-xl border border-gray-300 px-5 font-semibold" onClick={() => location.reload()}>
            Try again
          </button>
        )}
        <Link href={`/i/${token}`} className="inline-flex min-h-12 items-center rounded-xl bg-[#1F2937] px-5 font-semibold text-white">
          Back to invite
        </Link>
      </div>
    </div>
  );
}
