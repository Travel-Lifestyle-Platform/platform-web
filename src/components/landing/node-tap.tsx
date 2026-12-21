"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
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

/**
 * A diagram box as a button. When the diagram is icons only, a tap opens a bubble with the box's words;
 * it closes on a second tap, a tap elsewhere or Escape. With words visible the bubble never shows.
 */
export function NodeTap({ name, sub, tag, className, style, pressed, onPress, children }: Props) {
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

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      onClick={() => {
        setOpen(!open);
        onPress?.();
      }}
      className={cn(className, "relative cursor-pointer @min-[52rem]:cursor-default", onPress && "@min-[52rem]:cursor-pointer")}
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
