"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Ellipsis, LogOut, type LucideIcon } from "lucide-react";
import { brand } from "@/design/tokens";
import { logout } from "@/lib/api";

export type MenuItem = { label: string; onClick: () => void; icon?: LucideIcon; danger?: boolean };

export function OrgHeader({ back, menu = [], wide = false }: { back?: { href: string; label: string }; menu?: MenuItem[]; wide?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const items: MenuItem[] = [...menu, { label: "Log out", icon: LogOut, onClick: async () => { await logout(); router.push("/"); } }];
  return (
    <header className="glass sticky top-0 z-30 border-b border-line/70">
      <div className={`mx-auto flex h-14 items-center justify-between px-4 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
        <div className="w-28">
          {back && (
            <Link href={back.href} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-2 transition-colors hover:bg-subtle hover:text-ink">
              <ArrowLeft size={16} aria-hidden />
              {back.label}
            </Link>
          )}
        </div>
        <Link href="/dashboard" className="font-semibold tracking-tight text-ink">
          {brand.name}
        </Link>
        <div className="relative flex w-28 justify-end">
          <button className="-mr-2 grid size-11 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-subtle hover:text-ink" aria-label="More" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Ellipsis size={20} aria-hidden />
          </button>
          {open && (
            <>
              <div className="fixed inset-0" onClick={() => setOpen(false)} aria-hidden />
              <ul className="absolute top-12 right-0 z-40 w-56 origin-top-right overflow-hidden rounded-card bg-white py-1 shadow-pop ring-1 ring-black/5 motion-safe:animate-[fade_120ms_ease-out]" role="menu">
                {items.map((m) => {
                  const Icon = m.icon;
                  return (
                    <li key={m.label} className={m.danger ? "border-t border-line" : undefined}>
                      <button role="menuitem" className={`flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-sm font-medium hover:bg-subtle ${m.danger ? "text-danger" : "text-ink"}`} onClick={() => { setOpen(false); m.onClick(); }}>
                        {Icon && <Icon size={16} className={m.danger ? "text-danger" : "text-muted"} aria-hidden />}
                        {m.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
