"use client";

import { type FormEvent, type ReactNode, useState, useSyncExternalStore } from "react";
import { APPS } from "@/lib/landing/data";
import { clock, daylightText, sunPosition } from "@/lib/landing/sky";
import { cn } from "@/lib/utils";

// Demo household: the public page never shows a real person's data.
const SUNRISE = 7 * 60 + 52;
const SUNSET = 16 * 60 + 57;
const NEXT_HOURS = [
  { sky: "☁️", deg: 4 }, { sky: "🌥️", deg: 4 }, { sky: "☁️", deg: 3 }, { sky: "☁️", deg: 3 }, { sky: "🌙", deg: 2 },
];
const EXPENSES = [
  { desc: "Groceries", t: "09:12", amount: "€42.30" },
  { desc: "Coffee", t: "08:05", amount: "€3.20" },
  { desc: "Metro card", t: "Yesterday", amount: "€30.00" },
];

// The clock as an external store: one minute-precision value, null on the server so the HTML matches.
let minuteNow = new Date();
const subscribeClock = (onChange: () => void) => {
  const timer = setInterval(() => {
    const next = new Date();
    if (next.getMinutes() !== minuteNow.getMinutes()) {
      minuteNow = next;
      onChange();
    }
  }, 20_000);
  return () => clearInterval(timer);
};

function useNow(): Date | null {
  return useSyncExternalStore(subscribeClock, () => minuteNow, () => null);
}

/** `money`: the signed-in person's Finance tile (server-rendered); visitors get the demo household's. */
export function Hub({ money }: { money?: ReactNode }) {
  const [app, setApp] = useState<string | null>(null);
  const picked = APPS.find((a) => a.id === app);

  return (
    <section id="hub" className="mx-auto flex w-full max-w-[1000px] scroll-mt-20 flex-col gap-3 px-4 pb-10 sm:px-6">
      {/* Centred; below 44rem of width the tabs no longer fit with words, so they become icons only. */}
      <div className="@container">
      <div className="flex justify-center gap-2 p-0.5" aria-label="Apps">
        {APPS.map((a) => {
          const on = a.id === app;
          // A released product opens on tap; one still to come only explains itself here.
          if ("href" in a) {
            return (
              <a
                key={a.id}
                href={a.href}
                title={a.name}
                className="flex shrink-0 items-center gap-2 rounded-full border bg-card px-3.5 py-2 text-sm transition-colors hover:bg-secondary @min-[44rem]:px-4"
              >
                <span className="text-lg @min-[44rem]:text-base" aria-hidden>{a.emoji}</span>
                <span className="font-semibold @max-[44rem]:sr-only">{a.name}</span>
                <span className="text-[11px] text-muted-foreground @max-[44rem]:sr-only">open</span>
              </a>
            );
          }
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={on}
              title={a.name}
              onClick={() => setApp(on ? null : a.id)}
              className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full border bg-card px-3.5 py-2 text-sm transition-colors @min-[44rem]:px-4"
              style={on ? { borderColor: a.color, background: `color-mix(in oklab, ${a.color} 20%, transparent)` } : undefined}
            >
              <span className="text-lg @min-[44rem]:text-base" aria-hidden>{a.emoji}</span>
              <span className="font-semibold @max-[44rem]:sr-only">{a.name}</span>
              <span className="text-[11px] text-muted-foreground @max-[44rem]:sr-only">later</span>
            </button>
          );
        })}
      </div>
      </div>

      <div className="flex flex-col gap-3.5 rounded-[28px] border border-brand/40 bg-card p-4 shadow-[0_30px_80px_-30px_color-mix(in_oklab,var(--brand)_60%,transparent)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-heading text-xl font-semibold">Hub</span>
          <span className="text-xs text-muted-foreground">sample data · demo household</span>
        </div>
        <div className="flex flex-wrap gap-3">
          <Weather />
          {money ?? <DemoMoney />}
        </div>
        <p className="rounded-xl border border-dashed bg-secondary px-3 py-2.5 text-sm text-muted-foreground">
          {picked ? picked.note : "Tap an app above to open it; the ones still to come show what they will bring here."}
        </p>
      </div>
    </section>
  );
}

function Weather() {
  const now = useNow();
  const minutes = now ? now.getHours() * 60 + now.getMinutes() : 12 * 60;
  const sun = sunPosition(minutes, SUNRISE, SUNSET);
  const hour = now?.getHours() ?? 12;

  return (
    <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-3 rounded-[22px] border border-white/15 bg-[radial-gradient(260px_160px_at_85%_0%,color-mix(in_oklab,var(--sun)_30%,transparent),transparent_70%),linear-gradient(165deg,var(--sky-from),var(--sky-to)_80%)] p-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1">📍 Sofia</span>
        <span className="opacity-85">{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : ""}</span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col">
          <span className="font-heading text-5xl leading-none font-light tracking-tighter">{now ? clock(minutes) : "--:--"}</span>
          <span className="text-[11.5px] opacity-80">City from your settings</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="font-heading text-[44px] leading-none font-semibold">4°</span>
          <span className="text-xs opacity-90">☁️ Cloudy · feels 1°</span>
        </div>
      </div>
      <svg viewBox="0 0 180 84" className="block max-h-[120px] w-full" role="img" aria-label={daylightText(minutes, SUNRISE, SUNSET)}>
        <line x1="10" y1="70" x2="170" y2="70" stroke="rgba(255,255,255,0.25)" />
        <path d="M28 70 A62 62 0 0 1 152 70" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="3 4" />
        {sun.f > 0 && <path d={`M28 70 A62 62 0 0 1 ${sun.x.toFixed(1)} ${sun.y.toFixed(1)}`} fill="none" stroke="var(--sun)" strokeWidth="2.5" strokeLinecap="round" />}
        <circle cx={sun.x} cy={sun.y} r="6" fill="var(--sun)" />
        <text x="28" y="82" textAnchor="middle" fill="rgba(255,255,255,0.8)" fontSize="8">{clock(SUNRISE)}</text>
        <text x="152" y="82" textAnchor="middle" fill="rgba(255,255,255,0.8)" fontSize="8">{clock(SUNSET)}</text>
        {now && <text x="90" y="58" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="600">{daylightText(minutes, SUNRISE, SUNSET)}</text>}
      </svg>
      <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
        {NEXT_HOURS.map((h, i) => (
          <div key={i} className="flex flex-col gap-0.5 rounded-xl bg-white/12 px-0.5 py-2">
            <span className="opacity-80">{String((hour + i + 1) % 24).padStart(2, "0")}</span>
            <span className="text-base" aria-hidden>{h.sky}</span>
            <b>{h.deg}°</b>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {["💨 12 km/h NW", "💧 81%", "🌧 20% after 21:00"].map((c) => (
          <span key={c} className="rounded-full bg-white/12 px-2.5 py-1">{c}</span>
        ))}
      </div>
    </div>
  );
}

/** Demo quick-add: "coffee 2.50" lands in the list of this tab only and is gone on leaving; nothing reaches the platform. */
function DemoQuickAdd({ onAdd }: { onAdd: (e: { desc: string; t: string; amount: string }) => void }) {
  const [text, setText] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    const m = text.trim().match(/^(.*?)\s*(\d+(?:[.,]\d{1,2})?)\s*(€|eur)?$/i);
    if (!m || !m[1]) return;
    onAdd({ desc: m[1], t: "now", amount: `€${Number(m[2].replace(",", ".")).toFixed(2)}` });
    setText("");
  }
  return (
    <form onSubmit={submit} aria-label="Try quick-add" className="flex gap-2">
      <label className="sr-only" htmlFor="demo-add">Expense</label>
      <input
        id="demo-add"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={60}
        placeholder="Try it: coffee 2.50"
        className="h-9 min-w-0 flex-1 rounded-full border bg-background px-3 text-sm"
      />
      <button className="h-9 rounded-full bg-primary px-4 text-sm text-primary-foreground">Add</button>
    </form>
  );
}

export function DemoMoney() {
  const [expenses, setExpenses] = useState(EXPENSES);
  return (
    <div className="flex flex-[1_1_250px] flex-col gap-2.5">
      <div className="flex items-center gap-3.5 rounded-[20px] border border-travel/30 bg-travel/10 p-4">
        <svg width="58" height="58" viewBox="0 0 76 76" role="img" aria-label="First goal 62 percent saved">
          <circle cx="38" cy="38" r="30" fill="none" className="stroke-border" strokeWidth="9" />
          <circle cx="38" cy="38" r="30" fill="none" className="stroke-travel" strokeWidth="9" strokeLinecap="round" strokeDasharray="117 189" transform="rotate(-90 38 38)" />
        </svg>
        <div className="flex flex-col">
          <span className="text-xs text-travel">To first goal · Rome in May</span>
          <span className="font-heading text-3xl leading-tight font-semibold">€570</span>
          <span className="text-xs text-muted-foreground">€930 of €1,500 · on time</span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 rounded-[20px] border bg-secondary p-4">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Spent in December</span>
          <span className="text-warning">⚠ estimated</span>
        </div>
        <span className="font-heading text-3xl leading-tight font-semibold">€960</span>
        <div className="h-1.5 rounded-full bg-border">
          <div className="h-1.5 w-4/5 rounded-full bg-finance" />
        </div>
        <span className="text-xs text-muted-foreground">80% of the €1,200 budget</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">Latest expenses</span>
        {expenses.slice(0, 4).map((e, i) => (
          <div key={`${e.desc}-${i}`} className={cn("flex justify-between gap-3 rounded-[10px] bg-secondary px-3 py-2 text-sm")}>
            <span>{e.desc}</span>
            <span className="flex gap-3"><span className="text-muted-foreground">{e.t}</span><b>{e.amount}</b></span>
          </div>
        ))}
        <DemoQuickAdd onAdd={(e) => setExpenses((list) => [e, ...list])} />
      </div>
    </div>
  );
}
