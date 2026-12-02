"use client";
import { useEffect, useRef } from "react";

/** Bottom sheet dialog. Esc or scrim tap closes. */
export function Sheet({ open, onClose, labelledBy, children, className = "" }: { open: boolean; onClose: () => void; labelledBy: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40 animate-[fade_150ms_ease-out]" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 focus:outline-none pb-8 shadow-2xl animate-[sheet_250ms_ease-out] ${className}`}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-current opacity-20" aria-hidden />
        <button onClick={onClose} aria-label="Close" className="absolute top-2 right-2 z-10 grid h-11 w-11 place-items-center rounded-full text-xl opacity-70 hover:opacity-100">
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}
