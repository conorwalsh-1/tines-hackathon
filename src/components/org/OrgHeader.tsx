"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { brand } from "@/design/tokens";
import { logout } from "@/lib/api";

export type MenuItem = { label: string; onClick: () => void };

export function OrgHeader({ back, menu = [] }: { back?: { href: string; label: string }; menu?: MenuItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const items: MenuItem[] = [...menu, { label: "Log out", onClick: async () => { await logout(); router.push("/"); } }];
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <div className="w-24">
          {back && (
            <Link href={back.href} className="inline-flex min-h-11 items-center text-sm font-medium text-[#374151]">
              ← {back.label}
            </Link>
          )}
        </div>
        <Link href="/dashboard" className="font-bold tracking-tight">
          {brand.name}
        </Link>
        <div className="relative flex w-24 justify-end">
          <button className="min-h-11 min-w-11 rounded-lg text-xl" aria-label="More" aria-expanded={open} onClick={() => setOpen(!open)}>
            ⋯
          </button>
          {open && (
            <>
              <div className="fixed inset-0" onClick={() => setOpen(false)} aria-hidden />
              <ul className="absolute top-12 right-0 z-40 w-56 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white py-1 shadow-lg" role="menu">
                {items.map((m) => (
                  <li key={m.label}>
                    <button role="menuitem" className="min-h-11 w-full px-4 text-left hover:bg-[#F3F4F6]" onClick={() => { setOpen(false); m.onClick(); }}>
                      {m.label}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
