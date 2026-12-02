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
  const show = useCallback((text: string, opts?: { action?: ToastAction; tone?: "ok" | "error" }) => {
    clearTimeout(timer.current);
    const id = Date.now();
    setT({ id, text, action: opts?.action, tone: opts?.tone ?? "ok" });
    timer.current = setTimeout(() => setT((cur) => (cur?.id === id ? null : cur)), opts?.action ? 8000 : 4000);
  }, []);
  const clear = useCallback(() => setT(null), []);
  return (
    <ClearCtx.Provider value={clear}>
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-36 z-[60] flex justify-center px-4">
        {t && (
          <div key={t.id} className={`pointer-events-auto flex max-w-md items-center gap-4 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${t.tone === "error" ? "bg-red-700" : "bg-gray-900"}`}>
            <span>{t.text}</span>
            {t.action && (
              <button
                className="min-h-11 font-semibold underline underline-offset-2"
                onClick={() => {
                  t.action!.onClick();
                  setT(null);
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
