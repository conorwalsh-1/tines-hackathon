"use client";
import { useEffect, useRef, useState } from "react";

const EXIT_MS = 200;
const SWIPE_CLOSE_PX = 80;

/** Bottom sheet dialog. Esc, scrim tap, ✕ or swipe-down on the top area closes. Plays an exit animation before unmounting. */
export function Sheet({ open, onClose, labelledBy, children, className = "" }: { open: boolean; onClose: () => void; labelledBy: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Stay mounted while the exit animation plays.
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  const closing = shown && !open;

  // Keep the last open content on screen while closing (callers often render `{data && …}`).
  const lastChildren = useRef(children);
  if (open) lastChildren.current = children;

  // Swipe-to-close state.
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startY = useRef<number | null>(null);

  useEffect(() => {
    if (!closing) return;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => {
      setShown(false);
      setDragY(0);
    }, reduce ? 0 : EXIT_MS);
    return () => clearTimeout(t);
  }, [closing]);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => {
      if (prevFocus && document.contains(prevFocus)) prevFocus.focus({ preventScroll: true });
    };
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

  if (!shown) return null;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (closing || (e.pointerType === "mouse" && e.button !== 0)) return;
    startY.current = e.clientY;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startY.current === null) return;
    setDragY(Math.max(0, e.clientY - startY.current));
  };
  const endDrag = () => {
    if (startY.current === null) return;
    startY.current = null;
    setDragging(false);
    if (dragY > SWIPE_CLOSE_PX) closeRef.current();
    else setDragY(0);
  };

  // After a swipe, finish the slide from where the finger left off instead of replaying the keyframe.
  const swipedOut = closing && dragY > 0;
  const panelAnim = swipedOut ? "" : closing ? "motion-safe:animate-[sheet-out_200ms_ease-in_forwards]" : "motion-safe:animate-[sheet_250ms_ease-out]";
  const panelStyle: React.CSSProperties = swipedOut
    ? { transform: "translateY(100%)", transition: `transform ${EXIT_MS}ms ease-in` }
    : dragY > 0 || dragging
      ? { transform: `translateY(${dragY}px)`, transition: dragging ? "none" : `transform ${EXIT_MS}ms ease-out` }
      : { transition: `transform ${EXIT_MS}ms ease-out` };

  return (
    <div className={`fixed inset-0 z-50 flex items-end justify-center ${closing ? "pointer-events-none" : ""}`}>
      <div
        className={`absolute inset-0 bg-black/40 ${closing ? "motion-safe:animate-[fade-out_200ms_ease-in_forwards]" : "motion-safe:animate-[fade_150ms_ease-out]"}`}
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        style={panelStyle}
        className={`relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 pt-0 pb-8 shadow-[0_-8px_32px_rgba(17,24,39,.18)] focus:outline-none ${panelAnim} ${className}`}
      >
        <div
          className="-mx-5 cursor-grab touch-none pt-3 pb-4 select-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-hidden
        >
          <div className="mx-auto h-1.5 w-10 rounded-full bg-current opacity-20" />
        </div>
        <button onClick={onClose} aria-label="Close" className="absolute top-2 right-2 z-10 grid h-11 w-11 place-items-center rounded-full text-xl opacity-70 transition-opacity hover:opacity-100">
          ✕
        </button>
        {open ? children : lastChildren.current}
      </div>
    </div>
  );
}
