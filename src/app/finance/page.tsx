import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { CATEGORIES, categoryName, type Expense, getExpenses, getMonth, type Month, money, monthName } from "@/lib/platform";
import { ActionForm } from "./action-form";
import { budget, confirm, edit, remove } from "./actions";
import { Bell, Curve, Estimated, field, outline, PaidPrompts, primary, QuickAdd, Select, Spent, when } from "./parts";

export const metadata: Metadata = { title: "Finance · Lifestyle Platform" };

export default function FinancePage({ searchParams }: PageProps<"/finance">) {
  return (
    <ProductPage>
      <Finance searchParams={searchParams} />
    </ProductPage>
  );
}

const shift = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

async function Finance({ searchParams }: Pick<PageProps<"/finance">, "searchParams">) {
  const session = await getSession();
  if (!session) return <SignInFirst what="Finance" />;
  const asked = (await searchParams).month;
  const wanted = typeof asked === "string" && /^\d{4}-\d{2}$/.test(asked) ? asked : undefined;
  const [month, expenses] = await Promise.all([getMonth(session.accessToken, wanted), getExpenses(session.accessToken, wanted)]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading text-3xl font-semibold">Finance</h1>
        <p className="mt-2 text-muted-foreground">Write what you spent in one line. Estimates from Shopping wait for the real amount.</p>
      </div>

      <QuickAdd />
      <div className="flex flex-wrap gap-2 text-sm">
        <a href="/finance/receipt" className={outline}>📷 Scan a receipt</a>
        <a href="/finance/plan" className={outline}>Income &amp; fixed costs</a>
      </div>

      {!month || !expenses ? (
        <Unreachable what="Finance" />
      ) : (
        <>
          <nav aria-label="Month" className="flex items-center justify-between">
            <a href={`/finance?month=${shift(month.month, -1)}`} className={outline}>← Earlier</a>
            <span className="font-heading text-lg font-semibold">{monthName(month.month)}</span>
            <a href={`/finance?month=${shift(month.month, 1)}`} className={outline}>Later →</a>
          </nav>

          <Bell missing={month.missing} />
          <PaidPrompts paid={month.paid} />

          <section aria-label="Overview" className="flex flex-col gap-4">
            <Spent month={month} />
            <Curve month={month} />
            <ByCategory month={month} />
            <details className="rounded-xl border px-3 py-2">
              <summary className="cursor-pointer text-sm">{month.budget ? `Budget: ${money(month.budget)} a month` : "Set a monthly budget"}</summary>
              <ActionForm action={budget} label="Monthly budget" className="mt-2 flex flex-wrap gap-2">
                <label className="sr-only" htmlFor="budget">Monthly budget in EUR</label>
                <input id="budget" name="budget" inputMode="decimal" required defaultValue={month.budget ?? ""} placeholder="e.g. 1200" className={`${field} w-36`} />
                <SubmitButton className={primary}>Save</SubmitButton>
              </ActionForm>
            </details>
            {month.forecast && <ForecastLine forecast={month.forecast} />}
          </section>

          <section id="expenses" aria-label="Expenses" className="flex scroll-mt-20 flex-col gap-3">
            <h2 className="font-heading text-xl font-semibold">Expenses</h2>
            {expenses.length === 0 ? (
              <p className="text-muted-foreground">Nothing this month yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {expenses.map((e) => <Row key={e.id} expense={e} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function ByCategory({ month }: { month: Month }) {
  const rows = CATEGORIES.map((c) => [c, month.byCategory[c] ?? 0] as const).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (rows.length === 0) return null;
  const top = rows[0][1];
  return (
    <ul aria-label="By category" className="flex flex-col gap-1.5 text-sm">
      {rows.map(([c, v]) => (
        <li key={c} className="grid grid-cols-[7rem_1fr_auto] items-center gap-2">
          <span>{categoryName(c)}</span>
          <span className="h-2 rounded-full bg-finance/70" style={{ width: `${Math.max(4, (v / top) * 100)}%` }} />
          <b>{money(v)}</b>
        </li>
      ))}
    </ul>
  );
}

function ForecastLine({ forecast }: { forecast: NonNullable<Month["forecast"]> }) {
  if (forecast.income === null) {
    return (
      <p className="text-sm text-muted-foreground">
        Add your income and fixed costs to see roughly how much is left each month. <a href="/finance/plan" className="underline">Plan →</a>
      </p>
    );
  }
  return (
    <p className="rounded-xl border bg-secondary px-3 py-2 text-sm">
      Left per month: <b>{money(forecast.left)}</b> ({money(forecast.income)} income − {money(forecast.recurring)} fixed − {money(forecast.variable)} other)
      {forecast.rough && <> · <Estimated label="rough until 3 months of data" /></>}
    </p>
  );
}

function Row({ expense: e }: { expense: Expense }) {
  const foreign = e.currency !== "EUR" && e.amount !== null;
  return (
    <li className="flex flex-col gap-2 rounded-2xl border bg-card px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">{e.note}</p>
          <p className="text-sm text-muted-foreground">
            {when(e)} · {categoryName(e.category)}
            {e.status === "ESTIMATED" && <> · <Estimated /></>}
            {e.status === "UNCONFIRMED" && <> · <Estimated label="paid?" /></>}
          </p>
        </div>
        <div className="text-right">
          <b>{e.amount === null ? "amount?" : money(e.amount, e.currency)}</b>
          {foreign && <p className="text-xs text-muted-foreground">= {money(e.amountEur)} at {e.rateDate}</p>}
        </div>
      </div>

      {e.lines.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-sm text-muted-foreground">
          {e.lines.map((l) => (
            <li key={l.position} className="flex justify-between gap-2">
              <span>{l.name}</span>
              <span>{l.amount === null ? <span className="text-warning">🔔 price?</span> : money(l.amount, e.currency)}</span>
            </li>
          ))}
        </ul>
      )}

      <details>
        <summary className="cursor-pointer text-sm text-muted-foreground">Change</summary>
        <ActionForm action={edit} label={`Change ${e.note}`} className="mt-2 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={e.id} />
          <label className="sr-only" htmlFor={`note-${e.id}`}>What</label>
          <input id={`note-${e.id}`} name="note" defaultValue={e.note} maxLength={200} className={`${field} min-w-0 flex-1`} />
          {e.lines.length === 0 && (
            <>
              <label className="sr-only" htmlFor={`amount-${e.id}`}>Amount</label>
              <input id={`amount-${e.id}`} name="amount" inputMode="decimal" defaultValue={e.amount ?? ""} placeholder="amount" className={`${field} w-28`} />
              <label className="sr-only" htmlFor={`currency-${e.id}`}>Currency</label>
              <input id={`currency-${e.id}`} name="currency" defaultValue={e.currency} maxLength={3} className={`${field} w-20 uppercase`} />
            </>
          )}
          {e.lines.filter((l) => l.amount === null).map((l) => (
            <span key={l.position} className="flex items-center gap-2">
              <label htmlFor={`line-${e.id}-${l.position}`} className="text-sm">{l.name}</label>
              <input id={`line-${e.id}-${l.position}`} name={`line-${l.position}`} inputMode="decimal" placeholder="price" className={`${field} w-24`} />
            </span>
          ))}
          <label className="sr-only" htmlFor={`category-${e.id}`}>Category</label>
          <Select id={`category-${e.id}`} name="category" defaultValue={e.category}>
            {/* Fixed costs is the recurring costs' own category: not offered for other expenses. */}
            {CATEGORIES.filter((c) => c !== "FIXED" || e.category === "FIXED").map((c) => <option key={c} value={c}>{categoryName(c)}</option>)}
          </Select>
          <SubmitButton className={primary}>Save</SubmitButton>
        </ActionForm>
        <div className="mt-2 flex flex-wrap gap-2">
          {e.status !== "CONFIRMED" && e.amount !== null && (
            <ActionForm action={confirm} label={`Confirm ${e.note}`}>
              <input type="hidden" name="id" value={e.id} />
              <SubmitButton className={outline}>{e.status === "UNCONFIRMED" ? "Paid" : "Amount is right"}</SubmitButton>
            </ActionForm>
          )}
          <form action={remove}>
            <input type="hidden" name="id" value={e.id} />
            <SubmitButton className={outline}>{e.source === "RECURRING" ? "Not this month" : "Delete"}</SubmitButton>
          </form>
        </div>
      </details>
    </li>
  );
}
