"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const LINKS = [
  ["/#hub", "Hub"],
  ["/#architecture", "Architecture"],
  ["/#system", "System design"],
  ["/#nudges", "Nudges"],
  ["/#status", "Status"],
];

/** Links in a row on wide screens; behind a menu button on phones. `account` (sign in/out) stays top right on both. */
export function SiteNav({ account }: { account?: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="mx-auto w-full max-w-[1240px] px-4 pt-4 sm:px-6">
      <nav aria-label="Main" className="rounded-[28px] border bg-card/85 py-2 pr-2.5 pl-4 backdrop-blur md:rounded-full">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 font-heading text-[17px] font-semibold whitespace-nowrap">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
            <img src="/brand/logo.svg" alt="" width={26} height={26} />
            <span className="max-sm:sr-only">Lifestyle Platform</span>
          </Link>
          <div className="hidden items-center gap-5 text-sm whitespace-nowrap md:flex">
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} className="text-muted-foreground hover:text-foreground">{label}</a>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            {account}
            <button
              type="button"
              className="flex size-9 cursor-pointer items-center justify-center rounded-full hover:bg-accent md:hidden"
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen(!open)}
            >
              {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
          </div>
        </div>
        {open && (
          <div id="site-menu" className="flex flex-col pt-2 pb-1 md:hidden">
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-[15px] hover:bg-accent">
                {label}
              </a>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}
