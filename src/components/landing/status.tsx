import { C, SHIPPED } from "@/lib/landing/data";
import { Card, Section } from "./section";

// R1 shows only "operational" and what shipped; 7-day uptime and charts arrive in R1.1.
export function Status() {
  return (
    <Section id="status" eyebrow="05 / status" color={C.green} title="Watched around the clock">
      <div className="flex w-fit items-center gap-2.5 rounded-full border border-success/35 bg-success/10 px-4 py-2.5 font-semibold text-success">
        <span className="blink size-2 rounded-full bg-success" aria-hidden />
        All systems operational
      </div>
      <Card className="flex max-w-[640px] flex-col gap-3">
        <div className="flex flex-wrap justify-between gap-2">
          <span className="font-semibold">What shipped</span>
          <span className="text-sm text-muted-foreground">from release notes</span>
        </div>
        <ul className="flex flex-col gap-3">
          {SHIPPED.map((p) => (
            <li key={p.what} className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px]" style={{ color: p.color, background: `color-mix(in oklab, ${p.color} 14%, transparent)` }}>{p.kind}</span>
              <div className="flex flex-col">
                <span className="text-sm">{p.what}</span>
                <span className="text-xs text-muted-foreground">{p.when}</span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-[13px] text-muted-foreground">Only totals are shown here. Who did what lives in an audit log that only the owner can open.</p>
    </Section>
  );
}
