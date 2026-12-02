"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import type { Event, Guest } from "@/contracts/types";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { orgApi } from "@/lib/api";
import { money } from "@/lib/format";
import { channelFor } from "@/lib/rules";
import { btn, btnSecondary, CHANNEL_LABEL } from "./ui";

export const btnDanger = `${btn} bg-danger text-white shadow-card hover:bg-[#991B1B]`;

/** Permanent delete with a confirm (ux/screens/delete-event.md). Three variants: draft · sent · someone paid online. */
export function DeleteEventSheet({ open, onClose, event, guests }: { open: boolean; onClose: () => void; event: Event; guests: Guest[] }) {
  const router = useRouter();
  const toast = useToast();
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    setFailed(false);
    const t = setTimeout(() => cancelRef.current?.focus(), 50); // focus Cancel, so Enter never deletes by accident
    return () => clearTimeout(t);
  }, [open]);

  const invited = guests.filter((g) => g.invited_at);
  const toTell = invited.filter((g) => g.rsvp !== "no");
  const paid = guests.filter((g) => g.payment_status === "paid_online");
  const paidCents = paid.reduce((a, g) => a + g.amount_due_cents, 0);
  const sent = invited.length > 0;
  const byChannel = Object.entries(toTell.reduce<Record<string, number>>((a, g) => ((a[channelFor(g)] = (a[channelFor(g)] ?? 0) + 1), a), {}))
    .map(([c, n]) => `${n} ${CHANNEL_LABEL[c as keyof typeof CHANNEL_LABEL]}`)
    .join(" · ");
  const willNotify = sent && notify && toTell.length > 0;

  async function del() {
    setBusy(true);
    setFailed(false);
    const r = await orgApi("delete_event", { event_id: event.event_id, notify_guests: willNotify });
    setBusy(false);
    if (!r.ok && r.status !== 404) return setFailed(true); // 404 = already deleted elsewhere: treat as done
    const n = r.ok ? r.data.notified : 0;
    toast(n ? `✓ Deleted · ${n} guest${n === 1 ? "" : "s"} told` : `✓ Deleted "${event.title}"`);
    router.push("/dashboard");
  }

  return (
    <Sheet open={open} onClose={busy ? () => {} : onClose} labelledBy="delete-h" className="bg-white text-ink">
      <h2 id="delete-h" className="text-xl font-semibold">
        Delete &ldquo;{event.title}&rdquo;?
      </h2>
      <div className="mt-2 space-y-3 text-ink-2">
        {!sent ? (
          <p>It hasn&apos;t been sent to anyone yet. This can&apos;t be undone.</p>
        ) : (
          <>
            <p>
              {invited.length} guest{invited.length === 1 ? " has their" : "s have their"} invite link. It will stop working. This can&apos;t be undone.
            </p>
            {paid.length > 0 && (
              <div className="flex gap-2.5 rounded-lg bg-warn-bg p-3 text-sm text-warn-ink">
                <TriangleAlert size={18} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden />
                <p>
                  <strong>
                    {paid.length} guest{paid.length === 1 ? " has" : "s have"} paid {money(paidCents)} online.
                  </strong>{" "}
                  Refunds aren&apos;t automatic. Sort them out with each guest before you delete.
                </p>
              </div>
            )}
            {toTell.length > 0 && (
              <label className="flex min-h-11 cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 size-5 accent-[#1F2937]" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
                <span>
                  <span className="font-medium text-ink">Tell guests it&apos;s cancelled</span>
                  <span className="block text-sm text-muted">{byChannel}</span>
                </span>
              </label>
            )}
          </>
        )}
        {failed && (
          <p className="text-sm font-medium text-danger" role="alert">
            Couldn&apos;t delete the event. Try again.
          </p>
        )}
      </div>
      <div className="mt-5 flex flex-col gap-2">
        <button className={btnDanger} onClick={del} disabled={busy}>
          {busy ? "Deleting…" : willNotify ? `Delete and tell ${toTell.length} guest${toTell.length === 1 ? "" : "s"}` : sent && toTell.length ? "Delete without telling anyone" : "Delete event"}
        </button>
        <button ref={cancelRef} className={btnSecondary} onClick={onClose} disabled={busy}>
          Cancel
        </button>
      </div>
    </Sheet>
  );
}
