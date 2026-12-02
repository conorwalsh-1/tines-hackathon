"use client";
import { useEffect, useState } from "react";

// Renders the app only in the browser, so pages can read the URL directly (static export on Tines 3B).
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? <>{children}</> : null;
}
