"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useParams } from "@/lib/params";
import { useEffect, useState } from "react";
import { orgApi } from "@/lib/api";
import { btnPrimary } from "@/components/org/ui";

export default function Auth() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    orgApi("verify_login", { token }).then((r) => (r.ok ? router.replace("/dashboard") : setFailed(true)));
  }, [token, router]);
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center text-[#111827]">
      {failed ? (
        <div>
          <h1 className="text-xl font-semibold">This login link has expired.</h1>
          <Link href="/login" className={`${btnPrimary} mt-4`}>
            Send a new link
          </Link>
        </div>
      ) : (
        <p className="flex items-center gap-3" aria-live="polite">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#D1D5DB] border-t-[#1F2937]" aria-hidden /> Logging you in…
        </p>
      )}
    </main>
  );
}
