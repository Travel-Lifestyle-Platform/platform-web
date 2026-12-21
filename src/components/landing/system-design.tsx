import { C, FAILURES, PATTERNS, REQUEST_STEPS } from "@/lib/landing/data";
import { Card, Section } from "./section";

type Box = { name: string; sub: string; color: string; pattern?: number; x: number; y: number; w: number };
type Edge = { d: string; color: string; dots?: number; dur?: number; dashed?: boolean };
type Note = { x: number; y: number; text: string; color: string; anchor?: "start" | "middle" };

const BOX = {
  you: { name: "You", sub: "browser · phone", color: C.cyan },
  edge: { name: "Edge", sub: "TLS · limit per IP", color: C.cyan, pattern: 1 },
  proxy: { name: "Reverse proxy", sub: "healthy replica only", color: C.cyan, pattern: 2 },
  gateway: { name: "API gateway", sub: "auth · 5 s timeout", color: C.cyan, pattern: 3 },
  service: { name: "Finance service", sub: "add €3.20 coffee", color: C.finance, pattern: 4 },
  cache: { name: "Cache", sub: "read first · idea", color: C.amber, pattern: 5 },
  db: { name: "Database", sub: "Finance only", color: C.cyan, pattern: 6 },
  outbox: { name: "Outbox", sub: "expense + event, one save", color: C.violet, pattern: 7 },
  queue: { name: "Message queue", sub: "expense.added", color: C.violet, pattern: 8 },
  consumers: { name: "Food · Notifications", sub: "listen and react", color: C.violet, pattern: 8 },
  dlq: { name: "Dead-letter queue", sub: "after 3 retries", color: C.red, pattern: 9 },
};
const at = (b: (typeof BOX)[keyof typeof BOX], x: number, y: number, w: number): Box => ({ ...b, x, y, w });

// Desktop: left to right, then down and back.
const WIDE = {
  viewBox: "0 0 1200 480",
  boxes: [
    at(BOX.you, 20, 40, 190), at(BOX.edge, 250, 40, 190), at(BOX.proxy, 480, 40, 190), at(BOX.gateway, 710, 40, 190),
    at(BOX.service, 960, 40, 210), at(BOX.cache, 730, 210, 190), at(BOX.db, 1000, 210, 170),
    at(BOX.outbox, 960, 370, 210), at(BOX.queue, 710, 370, 190), at(BOX.consumers, 480, 370, 190), at(BOX.dlq, 250, 370, 190),
  ],
  edges: [
    { d: "M210 73 H960", color: C.cyan, dots: 3, dur: 3.2 },
    { d: "M1000 106 V150 H825 V210", color: C.amber },
    { d: "M1110 106 V210", color: C.cyan },
    { d: "M1085 276 V370", color: C.violet },
    { d: "M960 403 H900", color: C.violet, dots: 1, dur: 1.2 },
    { d: "M710 403 H670", color: C.violet, dots: 1, dur: 1.2 },
    { d: "M480 403 H440", color: C.red, dots: 1, dur: 1.6, dashed: true },
  ] as Edge[],
  notes: [
    { x: 912, y: 142, text: "1 · cache", color: C.amber },
    { x: 1122, y: 160, text: "2 · miss", color: C.cyan, anchor: "start" },
    { x: 1095, y: 330, text: "same transaction", color: C.violet, anchor: "start" },
    { x: 555, y: 462, text: "retry ×3", color: C.red },
    { x: 20, y: 300, text: "read path: cache first, then database", color: "var(--muted-foreground)", anchor: "start" },
    { x: 20, y: 320, text: "write path: saved once, then announced", color: "var(--muted-foreground)", anchor: "start" },
  ] as Note[],
};

// Phone: one column top to bottom.
const TALL = {
  viewBox: "0 0 400 1110",
  boxes: [
    at(BOX.you, 80, 20, 240), at(BOX.edge, 80, 128, 240), at(BOX.proxy, 80, 236, 240), at(BOX.gateway, 80, 344, 240),
    at(BOX.service, 80, 452, 240), at(BOX.cache, 20, 580, 170), at(BOX.db, 210, 580, 170),
    at(BOX.outbox, 80, 708, 240), at(BOX.queue, 80, 816, 240), at(BOX.consumers, 80, 924, 240), at(BOX.dlq, 80, 1032, 240),
  ],
  edges: [
    { d: "M200 86 V452", color: C.cyan, dots: 3, dur: 3.2 },
    { d: "M160 518 V548 H105 V580", color: C.amber },
    { d: "M240 518 V548 H295 V580", color: C.cyan },
    { d: "M295 646 V676 H200 V708", color: C.violet },
    { d: "M200 774 V816", color: C.violet, dots: 1, dur: 1.2 },
    { d: "M200 882 V924", color: C.violet, dots: 1, dur: 1.2 },
    { d: "M200 990 V1032", color: C.red, dots: 1, dur: 1.6, dashed: true },
  ] as Edge[],
  notes: [{ x: 210, y: 1015, text: "retry ×3", color: C.red, anchor: "start" }] as Note[],
};

function PatternSvg({ layout, className }: { layout: typeof WIDE; className: string }) {
  return (
    <svg viewBox={layout.viewBox} className={`h-auto w-full ${className}`} role="img"
      aria-label="One expense through the system: rate limit, load balancing, timeouts, idempotency key, cache-aside, database per service, outbox, publish-subscribe, retry with dead-letter queue">
      {layout.edges.map((e) => (
        <g key={e.d}>
          <path d={e.d} fill="none" strokeWidth={2} strokeDasharray={e.dashed ? "5 5" : undefined} style={{ stroke: e.color, strokeOpacity: 0.45 }} />
          {Array.from({ length: e.dots ?? 2 }, (_, k) => (
            <circle key={k} r={4.5} className="motion-dot" style={{ fill: e.color }}>
              <animateMotion dur={`${e.dur ?? 2.4}s`} begin={`-${(k * (e.dur ?? 2.4)) / (e.dots ?? 2)}s`} repeatCount="indefinite" path={e.d} />
            </circle>
          ))}
        </g>
      ))}
      {layout.notes.map((n) => (
        <text key={n.text} x={n.x} y={n.y} textAnchor={n.anchor ?? "middle"} fontSize={11} className="font-mono" style={{ fill: n.color }}>{n.text}</text>
      ))}
      {layout.boxes.map((b) => (
        <g key={b.name}>
          <rect x={b.x} y={b.y} width={b.w} height={66} rx={14} strokeWidth={1.5} className="fill-secondary" style={{ stroke: b.color }} />
          <text x={b.x + b.w / 2} y={b.y + 29} textAnchor="middle" fontSize={14} fontWeight={600} className="fill-foreground">{b.name}</text>
          <text x={b.x + b.w / 2} y={b.y + 48} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{b.sub}</text>
          {b.pattern && (
            <>
              <circle cx={b.x + b.w - 4} cy={b.y + 4} r={11} style={{ fill: b.color }} />
              <text x={b.x + b.w - 4} y={b.y + 8} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-background">{b.pattern}</text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

const chip = "rounded-[10px] border bg-secondary px-2.5 py-1.5";

export function SystemDesign() {
  return (
    <Section id="system" eyebrow="03 / system design" color={C.cyan} title="Built to stay fast, correct and up">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap justify-between gap-2">
          <span className="font-semibold">Life of one request</span>
          <span className="text-sm text-muted-foreground">target: under 200 ms end to end</span>
        </div>
        {/* The pulse follows the steps: across on wide screens, down when they stack on a phone. */}
        <div className="relative h-1 rounded-full bg-accent max-sm:hidden">
          <span className="track-dot absolute -top-1 size-3 rounded-full bg-brand-2 shadow-[0_0_14px_var(--brand-2)]" />
        </div>
        <div className="relative">
          <div className="absolute top-2 bottom-2 left-1 w-1 rounded-full bg-accent sm:hidden" aria-hidden>
            <span className="track-dot-down absolute -left-1 size-3 rounded-full bg-brand-2 shadow-[0_0_14px_var(--brand-2)]" />
          </div>
          <ol className="grid gap-2.5 max-sm:pl-7 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
            {REQUEST_STEPS.map((s, i) => (
              <li key={s.name} className="flex flex-col gap-1 rounded-2xl border bg-secondary p-3.5">
                <span className="font-mono text-[11px] text-brand-2">{i + 1} · {s.ms}</span>
                <b className="text-[15px]">{s.name}</b>
                <span className="text-[12.5px] text-muted-foreground">{s.guard}</span>
              </li>
            ))}
          </ol>
        </div>
      </Card>

      <Card className="flex flex-col gap-4 bg-card/60">
        <div className="flex flex-wrap justify-between gap-2">
          <span className="font-semibold">One expense, nine patterns</span>
          <span className="text-sm text-muted-foreground">numbers match the list below</span>
        </div>
        <PatternSvg layout={WIDE} className="hidden sm:block" />
        <PatternSvg layout={TALL} className="mx-auto block max-w-[400px] sm:hidden" />
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-2.5">
          {PATTERNS.map((p, i) => (
            <li key={p.name} className="flex items-start gap-3 rounded-[14px] border bg-secondary px-3.5 py-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-background" style={{ background: p.color }}>{i + 1}</span>
              <div className="flex flex-col gap-0.5">
                <b className="text-sm">{p.name}</b>
                <span className="text-[12.5px] text-muted-foreground">{p.what}</span>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-3.5">
        <Card className="flex flex-col gap-3">
          <span className="font-semibold">Writes — exactly once</span>
          <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
            <span className={chip}>🚇 Add €3.20 coffee</span><span className="text-muted-foreground">→</span>
            <span className={chip} style={{ borderColor: C.red }}>signal drops · app retries</span><span className="text-muted-foreground">→</span>
            <span className={chip} style={{ borderColor: C.green }}>✓ one coffee, not two</span>
          </div>
          <p className="text-[13px] text-muted-foreground">In the metro you add a coffee and the signal drops. The app sends it again when it can. Each tap carries a one-time key, so the server sees the same key twice and keeps only the first.</p>
        </Card>
        <Card className="flex flex-col gap-3">
          <span className="font-semibold">Scale and recover</span>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[["×2", "replicas of the web app"], ["24 h", "most data lost, target"], ["2 h", "back online, target"]].map(([v, l]) => (
              <div key={l} className="rounded-xl bg-secondary p-2.5">
                <div className="font-heading text-[22px] font-semibold">{v}</div>
                <div className="text-[11px] text-muted-foreground">{l}</div>
              </div>
            ))}
          </div>
          <p className="text-[13px] text-muted-foreground">Nightly backups to separate storage; a restore is rehearsed before it is ever needed.</p>
        </Card>
      </div>

      <Card className="flex flex-col gap-3.5">
        <span className="font-semibold">When something breaks</span>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-2.5">
          {FAILURES.map((f) => (
            <li key={f.what} className="flex flex-col gap-1.5 rounded-2xl border bg-secondary p-3.5 text-[13px]">
              <span className="text-destructive">✕ {f.what}</span>
              <span className="text-success">✓ {f.then}</span>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}
