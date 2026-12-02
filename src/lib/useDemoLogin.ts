"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { orgApi } from "./api";
import { useToast } from "@/components/ui/Toast";

export function useDemoLogin() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const r = await orgApi("demo_login", {});
    if (r.ok) router.push("/events/evt_xmas");
    else {
      setBusy(false);
      toast("Couldn't start the demo. Try again", { tone: "error", action: { label: "Retry", onClick: go } });
    }
  };
  return { go, busy };
}
