import { connection } from "next/server";
import { Suspense } from "react";
import { C } from "@/lib/landing/data";
import { CHECK_NAMES, runChecks } from "@/lib/landing/health";
import { getShipped } from "@/lib/landing/shipped";
import { Card, Section } from "./section";

const KIND_COLOR: Record<string, string> = {
  feature: C.cyan,
  fix: C.green,
  performance: C.lime,
  security: C.amber,
  privacy: C.violet,
  ops: C.slate,
};

// R1 shows live checks and what shipped; 7-day uptime and charts arrive in R1.1.
export async function Status() {
  return (
    <Section id="status" eyebrow="05 / status" color={C.green} title="Watched around the clock">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-start gap-3.5">
        <Suspense fallback={<ChecksCard />}>
          <LiveChecks />
        </Suspense>
        <Shipped />
      </div>
      <p className="text-[13px] text-muted-foreground">Only totals are shown here. Who did what lives in an audit log that only the owner can open.</p>
    </Section>
  );
}

async function LiveChecks() {
  await connection(); // checked at request time, never baked into the build
  const { checks, at } = await runChecks();
  return <ChecksCard checks={checks} at={at} />;
}

function ChecksCard({ checks, at }: { checks?: Awaited<ReturnType<typeof runChecks>>["checks"]; at?: string }) {
  const allOk = checks?.every((c) => c.ok);
  const tone = !checks ? "var(--muted-foreground)" : allOk ? "var(--success)" : "var(--warning)";
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex w-fit items-center gap-2.5 rounded-full border px-4 py-2 font-semibold"
        style={{ color: tone, borderColor: `color-mix(in oklab, ${tone} 35%, transparent)`, background: `color-mix(in oklab, ${tone} 10%, transparent)` }}>
        <span className="blink size-2 rounded-full" style={{ background: tone }} aria-hidden />
        {!checks ? "Checking…" : allOk ? "All systems operational" : "Some parts need attention"}
      </div>
      <ul className="flex flex-col gap-2" aria-busy={!checks}>
        {(checks ?? CHECK_NAMES.map((name) => ({ name }))).map((c) => {
          const ok = "ok" in c ? c.ok : undefined;
          return (
            <li key={c.name} className="flex items-center justify-between gap-3 rounded-xl bg-secondary px-3.5 py-2.5 text-sm">
              <span className="flex items-center gap-2.5">
                <span className="flex size-5 items-center justify-center rounded-full text-xs font-bold text-background"
                  style={{ background: ok === undefined ? "var(--border)" : ok ? "var(--success)" : "var(--destructive)" }} aria-hidden>
                  {ok === undefined ? "" : ok ? "✓" : "!"}
                </span>
                {c.name}
                {ok !== undefined && <span className="sr-only">{ok ? "working" : "not working"}</span>}
              </span>
              <span className="font-mono text-xs text-muted-foreground">{"detail" in c ? c.detail : "…"}</span>
            </li>
          );
        })}
      </ul>
      <span className="text-xs text-muted-foreground">{at ? `checked ${at} · refreshed every minute` : "running checks"}</span>
    </Card>
  );
}

async function Shipped() {
  const shipped = await getShipped();
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap justify-between gap-2">
        <span className="font-semibold">What shipped</span>
        <span className="text-sm text-muted-foreground">from release notes</span>
      </div>
      {shipped === null ? (
        <p className="text-sm text-muted-foreground">Release notes are unavailable right now — try again later.</p>
      ) : shipped.length === 0 ? (
        <p className="text-sm text-muted-foreground">The first release is on its way — its notes will appear here.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shipped.map((p) => {
            const color = KIND_COLOR[p.kind] ?? C.slate;
            return (
              <li key={`${p.when}-${p.what}`} className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px]" style={{ color, background: `color-mix(in oklab, ${color} 14%, transparent)` }}>{p.kind}</span>
                <div className="flex flex-col">
                  <span className="text-sm">{p.what}</span>
                  <span className="text-xs text-muted-foreground">{p.when}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
