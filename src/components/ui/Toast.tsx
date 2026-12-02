"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type ToastAction = { label: string; onClick: () => void };
type ToastT = { id: number; text: string; action?: ToastAction; tone: "ok" | "error" };
type Show = (text: string, opts?: { action?: ToastAction; tone?: "ok" | "error" }) => void;
const Ctx = createContext<Show>(() => {});
const ClearCtx = createContext<() => void>(() => {});

export const useToast = () => useContext(Ctx);
export const useClearToast = () => useContext(ClearCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<ToastT | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Remaining lifetime of the current toast, so hover/focus can pause and resume it.
  const life = useRef<{ id: number; remaining: number; startedAt: number } | null>(null);

  const arm = useCallback((id: number, ms: number) => {
    clearTimeout(timer.current);
    life.current = { id, remaining: ms, startedAt: Date.now() };
    timer.current = setTimeout(() => setT((cur) => (cur?.id === id ? null : cur)), ms);
  }, []);

  const show = useCallback(
    (text: string, opts?: { action?: ToastAction; tone?: "ok" | "error" }) => {
      const id = Date.now();
      setT({ id, text, action: opts?.action, tone: opts?.tone ?? "ok" });
      arm(id, opts?.action ? 8000 : 4000);
    },
    [arm],
  );
  const clear = useCallback(() => {
    clearTimeout(timer.current);
    setT(null);
  }, []);

  const pause = () => {
    const l = life.current;
    if (!l || l.startedAt === Number.POSITIVE_INFINITY) return;
    clearTimeout(timer.current);
    l.remaining = Math.max(0, l.remaining - (Date.now() - l.startedAt));
    l.startedAt = Number.POSITIVE_INFINITY; // paused
  };
  const resume = () => {
    const l = life.current;
    if (!l || l.startedAt !== Number.POSITIVE_INFINITY) return;
    arm(l.id, Math.max(1500, l.remaining));
  };

  return (
    <ClearCtx.Provider value={clear}>
      <Ctx.Provider value={show}>
        {children}
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-36 z-[60] flex justify-center px-4">
          {t && (
            <div
              key={t.id}
              onMouseEnter={pause}
              onMouseLeave={resume}
              onFocus={pause}
              onBlur={resume}
              className={`pointer-events-auto flex max-w-md items-center gap-4 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-[0_4px_16px_rgba(17,24,39,.10)] motion-safe:animate-[rise_200ms_ease-out] ${t.tone === "error" ? "bg-[#B91C1C]" : "bg-[#1F2937]"}`}
            >
              <span>{t.text}</span>
              {t.action && (
                <button
                  className="min-h-11 shrink-0 font-semibold underline underline-offset-2"
                  onClick={() => {
                    t.action!.onClick();
                    clear();
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </div>
          )}
        </div>
      </Ctx.Provider>
    </ClearCtx.Provider>
  );
}
