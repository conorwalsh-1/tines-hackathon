"use client";
import type { CSSProperties } from "react";
import type { Theme } from "@/contracts/types";
import { themes } from "@/design/tokens";
import { BASE } from "@/lib/params";

export function themeVars(theme: Theme): CSSProperties {
  const t = themes[theme] ?? themes.christmas;
  return {
    "--t-bg": t.colors.bg,
    "--t-surface": t.colors.surface,
    "--t-primary": t.colors.primary,
    "--t-on-primary": t.colors.onPrimary,
    "--t-secondary": t.colors.secondary,
    "--t-accent": t.colors.accent,
    "--t-text": t.colors.text,
    "--t-muted": t.colors.muted,
    "--t-heading": `"${t.fonts.heading}"`,
    "--t-body": `"${t.fonts.body}"`,
    "--t-radius": t.radius,
  } as CSSProperties;
}

/** Decorative theme art; hides itself if the file is missing. */
export function ThemeArt({ theme, className = "" }: { theme: Theme; className?: string }) {
  const art = themes[theme]?.art;
  if (!art) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={art.startsWith("/") ? `${BASE}${art}` : art} alt="" className={`w-full object-cover ${className}`} onError={(e) => (e.currentTarget.style.display = "none")} />
  );
}
