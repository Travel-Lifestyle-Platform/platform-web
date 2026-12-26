import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { type Expense, type Month, money } from "@/lib/platform";
import { ActionForm } from "./action-form";
import { confirm, quickAdd, remove } from "./actions";

export const primary = buttonVariants({ size: "sm", className: "rounded-full" });
export const outline = buttonVariants({ size: "sm", variant: "outline", className: "rounded-full" });
export const field = "h-10 rounded-full border bg-background px-4";

/** A drop-down that looks like the other fields, with its arrow inside the rounded edge (the native one sticks out). */
export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <select {...props} className={`${field} w-full cursor-pointer appearance-none pr-9`} />
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
    </span>
  );
}

/** One line, like a note to yourself: "crackers 1.40", "ramen 400 JPY". Used on the Finance page and in the Hub. */
export function QuickAdd() {
  return (
    <ActionForm action={quickAdd} label="Add an expense" className="flex flex-wrap gap-2">
      <label className="sr-only" htmlFor="quick-add">Expense</label>
      <input
        id="quick-add"
        name="text"
        required
        maxLength={200}
        autoComplete="off"
        placeholder="e.g. crackers 1.40 or ramen 400 JPY"
        className={`${field} min-w-0 flex-1`}
      />
      <SubmitButton className={buttonVariants({ className: "h-10 rounded-full" })}>Add</SubmitButton>
    </ActionForm>
  );
}

/** Estimated values carry a subtle yellow marker until confirmed (ADR-020). */
export function Estimated({ label = "estimated" }: { label?: string }) {
  return (
    <span className="text-xs text-warning" title="Orientational: not confirmed yet">
      ⚠ {label}
    </span>
  );
}

/** "You have 3 amounts missing" — the bell that asks for prices nobody knew yet. */
export function Bell({ missing }: { missing: number }) {
  if (missing === 0) return null;
  return (
    <a href="/finance#expenses" className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
      <span aria-hidden>🔔</span>
      {missing === 1 ? "1 expense has no amount yet" : `${missing} expenses have no amount yet`} — add them
    </a>
  );
}

/** Recurring costs that came due ask once: paid, or not this month. */
export function PaidPrompts({ paid }: { paid: Month["paid"] }) {
  if (paid.length === 0) return null;
  return (
    <ul aria-label="Paid?" className="flex flex-col gap-2">
      {paid.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-secondary px-3 py-2 text-sm">
          <span>
            Is <b>{p.note}</b> ({money(p.amount, p.currency)}) paid?
          </span>
          <span className="flex gap-2">
            <ActionForm action={confirm} label={`${p.note} paid`}>
              <input type="hidden" name="id" value={p.id} />
              <SubmitButton className={primary}>Paid</SubmitButton>
            </ActionForm>
            <form action={remove}>
              <input type="hidden" name="id" value={p.id} />
              <SubmitButton className={outline}>Not this month</SubmitButton>
            </form>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Spent so far against the budget, as a bar. */
export function Spent({ month }: { month: Month }) {
  const share = month.budget ? Math.min(100, Math.round((month.spent / month.budget) * 100)) : null;
  const name = new Date(`${month.month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "long" });
  return (
    <div className="flex flex-col gap-1.5 rounded-[20px] border bg-secondary p-4">
      <div className="flex justify-between gap-2 text-xs">
        <span className="text-muted-foreground">Spent in {name}</span>
        {month.estimated > 0 && <Estimated label={`${money(month.estimated)} estimated`} />}
      </div>
      <span className="font-heading text-3xl leading-tight font-semibold">{money(month.spent)}</span>
      {share !== null && (
        <>
          <div className="h-1.5 rounded-full bg-border">
            <div className={`h-1.5 rounded-full ${month.spent > (month.budget ?? 0) ? "bg-destructive" : "bg-finance"}`} style={{ width: `${share}%` }} />
          </div>
          <span className="text-xs text-muted-foreground">
            {Math.round((month.spent / month.budget!) * 100)}% of the {money(month.budget)} budget
          </span>
        </>
      )}
    </div>
  );
}

/** The month's spending curve (cumulative) against a straight budget line from 0 to the budget on the last day. */
export function Curve({ month }: { month: Month }) {
  const W = 300;
  const H = 120;
  const top = Math.max(month.budget ?? 0, month.spent, 1);
  const x = (day: number) => (day / month.days) * W;
  const y = (eur: number) => H - (eur / top) * (H - 8);
  const points = [`0,${H}`, ...month.curve.map((p) => `${x(p.day).toFixed(1)},${y(p.spent).toFixed(1)}`)].join(" ");
  const last = month.curve.at(-1);
  const pace = month.budget && last ? (month.budget / month.days) * last.day : null;
  const label = month.budget
    ? `Spent ${money(month.spent)} of ${money(month.budget)}${pace !== null ? `; on pace would be ${money(pace)} by today` : ""}`
    : `Spent ${money(month.spent)} this month`;
  return (
    <figure className="flex flex-col gap-1">
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full" role="img" aria-label={label}>
        <line x1="0" y1={H} x2={W} y2={H} className="stroke-border" />
        {month.budget && <line x1="0" y1={H} x2={W} y2={y(month.budget)} className="stroke-muted-foreground" strokeDasharray="4 4" />}
        {month.curve.length > 0 && <polyline points={points} fill="none" className="stroke-finance" strokeWidth="2.5" strokeLinejoin="round" />}
        <text x="0" y={H + 12} fontSize="9" className="fill-muted-foreground">1</text>
        <text x={W} y={H + 12} fontSize="9" textAnchor="end" className="fill-muted-foreground">{month.days}</text>
      </svg>
      <figcaption className="text-xs text-muted-foreground">{label}. Dashed: the budget spread evenly over the month.</figcaption>
    </figure>
  );
}

export function when(e: Pick<Expense, "spentAt">) {
  return new Date(e.spentAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
