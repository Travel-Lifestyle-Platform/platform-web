"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  sub: string;
  tag?: string;
  className: string;
  style: CSSProperties;
  pressed?: boolean;
  onPress?: () => void;
  children: ReactNode;
};

// Diagrams switch to icons below 52rem of their own width (≈ 908 px of window); a little slack so a
// button is always there when icons are, at the cost of a few idle buttons between 908 and 960 px.
const NARROW = "(max-width: 960px)";
const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

/**
 * A diagram box. It is a button only where a tap does something: it can be selected, or the diagram is narrow.
 * In a narrow (icons only) diagram a tap opens a bubble with the box's words;
 * it closes on a second tap, a tap elsewhere or Escape. With words visible the bubble never shows.
 */
export function NodeTap({ name, sub, tag, className, style, pressed, onPress, children }: Props) {
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches, () => false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (!narrow && !onPress) return <div className={className} style={style}>{children}</div>;

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      onClick={() => {
        setOpen(!open);
        onPress?.();
      }}
      className={cn(className, "relative cursor-pointer")}
      style={style}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-10 mb-2 hidden w-max max-w-40 -translate-x-1/2 flex-col gap-0.5 rounded-xl border bg-popover px-3 py-2 text-left text-popover-foreground shadow-lg @max-[52rem]:flex"
        >
          <b className="text-[13px] leading-tight">{name}</b>
          <span className="text-[11.5px] leading-snug text-muted-foreground">{sub}</span>
          {tag && <span className="text-[10.5px] font-semibold text-brand-3">{tag}</span>}
          <span className="absolute top-full left-1/2 -mt-1 size-2 -translate-x-1/2 rotate-45 border-r border-b bg-popover" aria-hidden />
        </span>
      )}
    </button>
  );
}
