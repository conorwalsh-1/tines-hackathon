"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useParams } from "@/lib/params";
import { useEffect, useState } from "react";
import { orgApi } from "@/lib/api";
import { Clock } from "lucide-react";
import { btnPrimary, card, h1Cls, Spinner } from "@/components/org/ui";

export default function Auth() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    orgApi("verify_login", { token }).then((r) => (r.ok ? router.replace("/dashboard") : setFailed(true)));
  }, [token, router]);
  return (
    <main className="grid min-h-dvh place-items-center p-5 text-ink">
      {failed ? (
        <div className={`${card} w-full max-w-sm p-6 text-center motion-safe:animate-[rise_250ms_ease-out]`}>
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-warn-bg text-warn" aria-hidden>
            <Clock size={22} />
          </span>
          <h1 className={`${h1Cls} mt-4`}>This link has expired</h1>
          <p className="mt-2 text-sm text-muted-strong">Login links work for 15 minutes. Get a fresh one and you&apos;re straight in.</p>
          <Link href="/login" className={`${btnPrimary} mt-6 w-full`}>
            Send a new link
          </Link>
        </div>
      ) : (
        <p className="flex items-center gap-3 text-sm font-medium text-muted-strong" aria-live="polite">
          <Spinner /> Logging you in…
        </p>
      )}
    </main>
  );
}
