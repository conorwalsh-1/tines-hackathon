"use client";
import Link from "next/link";
import { useState } from "react";
import { brand } from "@/design/tokens";
import { orgApi } from "@/lib/api";
import { useDemoLogin } from "@/lib/useDemoLogin";
import { useToast } from "@/components/ui/Toast";
import { Mail } from "lucide-react";
import { btnPrimary, btnSecondary, card, h1Cls, inputCls, Label, Spinner } from "@/components/org/ui";

export default function Login() {
  const demo = useDemoLogin();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("That doesn't look like an email address");
    setBusy(true);
    const r = await orgApi("request_login", { email });
    setBusy(false);
    if (r.ok) setSent(email);
    else toast("Didn't send. Try again", { tone: "error", action: { label: "Retry", onClick: () => send() } });
  }

  return (
    <main className="flex min-h-dvh flex-col items-center px-5 py-10 text-ink sm:justify-center">
      <Link href="/" className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight">
        {brand.name}
      </Link>
      <div className={`${card} mt-8 w-full max-w-sm p-6`}>
        {sent ? (
          <div className="flex flex-col items-center text-center motion-safe:animate-[rise_250ms_ease-out]" aria-live="polite">
            <span className="grid size-12 place-items-center rounded-full bg-ok-bg text-ok" aria-hidden>
              <Mail size={22} />
            </span>
            <h1 className={`${h1Cls} mt-4`}>Check your email</h1>
            <p className="mt-2 text-sm text-muted-strong">
              We sent a login link to <strong className="font-semibold text-ink">{sent}</strong>. It works for 15 minutes.
            </p>
            <button className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-muted-strong underline-offset-4 hover:text-ink hover:underline" onClick={() => setSent(null)}>
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <h1 className={h1Cls}>Log in</h1>
            <p className="mt-1 text-sm text-muted">We&apos;ll email you a one-time link. No password needed.</p>
            <form onSubmit={send} className="mt-6 space-y-4" noValidate>
              <Label text="Email">
                <input type="email" autoComplete="email" placeholder="you@example.com" className={inputCls} value={email} onChange={(e) => { setEmail(e.target.value); setErr(null); }} aria-invalid={!!err} aria-describedby={err ? "email-err" : undefined} />
              </Label>
              {err && <p id="email-err" className="-mt-2 text-sm font-medium text-danger">{err}</p>}
              <button className={`${btnPrimary} w-full`} disabled={busy}>
                {busy ? <><Spinner />Sending…</> : "Send me a login link"}
              </button>
            </form>
          </>
        )}
        <div className="my-6 flex items-center gap-3 text-xs text-muted" aria-hidden>
          <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
        </div>
        <button className={`${btnSecondary} w-full`} onClick={demo.go} disabled={demo.busy}>
          {demo.busy ? <><Spinner />Opening the demo…</> : "Try the demo"}
        </button>
      </div>
    </main>
  );
}
