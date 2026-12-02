"use client";
import Link from "next/link";
import { useState } from "react";
import { brand } from "@/design/tokens";
import { orgApi } from "@/lib/api";
import { useDemoLogin } from "@/lib/useDemoLogin";
import { useToast } from "@/components/ui/Toast";
import { btnPrimary, btnSecondary, inputCls, Label } from "@/components/org/ui";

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
    <main className="mx-auto max-w-sm px-5 py-10 text-[#111827]">
      <Link href="/" className="font-bold">
        {brand.name}
      </Link>
      <h1 className="mt-8 text-2xl font-bold">Log in</h1>
      {sent ? (
        <div className="mt-4 space-y-3">
          <p>
            Check your email. We sent a link to <strong>{sent}</strong>. It works for 15 minutes.
          </p>
          <button className="font-semibold underline" onClick={() => setSent(null)}>
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={send} className="mt-4 space-y-3" noValidate>
          <Label text="Your email">
            <input type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => { setEmail(e.target.value); setErr(null); }} aria-invalid={!!err} aria-describedby={err ? "email-err" : undefined} />
          </Label>
          {err && <p id="email-err" className="text-sm font-medium text-[#B91C1C]">{err}</p>}
          <button className={`${btnPrimary} w-full`} disabled={busy}>
            {busy ? "Sending…" : "Send me a login link"}
          </button>
        </form>
      )}
      <div className="my-6 border-t border-[#E5E7EB]" />
      <button className={`${btnSecondary} w-full`} onClick={demo.go} disabled={demo.busy}>
        Try the demo
      </button>
    </main>
  );
}
