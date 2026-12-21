"use client";

import { useEffect, useState } from "react";
import { C, NUDGE_COLOR, NUDGE_FLOW, NUDGES, SERVICES } from "@/lib/landing/data";
import { rotate } from "@/lib/landing/sky";
import { FlowDiagram } from "./flow-diagram";
import { Section } from "./section";

const RULES = [
  ["Suggests, never acts", "no payments, purchases or changes"],
  ["Own data only", "each service reads only what it already has"],
  ["Derived values only", 'says "on track", never shows your salary'],
  ["Nothing trained on you", "rules and your own history, nothing more"],
];

export function Nudges() {
  const [service, setService] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    // Content that changes by itself is distracting for people who ask for less motion.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setTick((t) => t + 1), 4000);
    return () => clearInterval(timer);
  }, []);

  const pool = service ? NUDGES.filter((g) => g.svc === service) : NUDGES;
  const start = tick % pool.length;
  const note = SERVICES.find((s) => s.id === service)?.note;

  return (
    <Section id="nudges" eyebrow="04 / nudges" color={C.lime} title="Small hints from every part"
      intro="Each service looks only at its own data and your own history, and suggests one thing when it helps. Notifications decides when to tell you, and respects quiet hours. Nothing buys, pays or changes anything. Tap a service to see what it uses.">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
        {rotate(pool, start, 3).map((g, i) => {
          const c = NUDGE_COLOR[g.svc];
          return (
            <div key={g.text} className="flex flex-col gap-2.5 rounded-[18px] border bg-card px-4.5 py-4 transition-opacity"
              style={i === 0 ? { borderColor: `color-mix(in oklab, ${c} 50%, transparent)`, background: `radial-gradient(260px 120px at 0% 0%, color-mix(in oklab, ${c} 18%, transparent), transparent 70%), var(--card)` } : { opacity: 0.75 }}>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ color: c, background: `color-mix(in oklab, ${c} 12%, transparent)` }}>✦ {g.svc}</span>
                <span className="text-[11.5px] text-muted-foreground">{g.when}</span>
              </div>
              <span className="text-[15px] leading-snug">{g.text}</span>
            </div>
          );
        })}
      </div>
      <div className="flex justify-center gap-1.5" aria-hidden>
        {pool.map((g, i) => (
          <span key={g.text} className="h-1.5 rounded-full transition-all" style={{ width: i === start ? 18 : 6, background: i === start ? NUDGE_COLOR[g.svc] : "var(--border)" }} />
        ))}
      </div>

      <FlowDiagram tiers={NUDGE_FLOW} selected={service} onSelect={(id) => { setService(service === id ? null : id); setTick(0); }} />

      <p className="rounded-2xl border bg-card px-4.5 py-3.5 text-sm text-muted-foreground">
        {note ?? "Tap a service above to see exactly what it uses, and filter the hints to it."}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-2.5">
        {RULES.map(([title, text]) => (
          <div key={title} className="rounded-2xl border bg-card px-4 py-3.5">
            <b className="text-sm">{title}</b>
            <div className="text-[13px] text-muted-foreground">{text}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}
