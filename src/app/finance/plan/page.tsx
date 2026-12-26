import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { getIncome, getMonth, getRecurring, money, monthName } from "@/lib/platform";
import { ActionForm } from "../action-form";
import { income, recurring, recurringMonth, removeRecurring } from "../actions";
import { Estimated, field, outline, primary } from "../parts";

export const metadata: Metadata = { title: "Plan · Finance · Lifestyle Platform" };

// Labels stay visible above the fields: a placeholder disappears as soon as you type and is cut off on a phone.
const label = "flex flex-col gap-1 text-sm";
const hint = "text-xs text-muted-foreground";

export default function PlanPage() {
  return (
    <ProductPage>
      <Plan />
    </ProductPage>
  );
}

async function Plan() {
  const session = await getSession();
  if (!session) return <SignInFirst what="Finance" />;
  const [inc, costs, month] = await Promise.all([getIncome(session.accessToken), getRecurring(session.accessToken), getMonth(session.accessToken)]);
  if (!inc || !costs || !month) return <Unreachable what="Finance" />;
  const current = month.month;
  const currentName = monthName(current);
  const forecast = month.forecast;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <a href="/finance" className="text-sm text-muted-foreground">← Finance</a>
        <h1 className="font-heading text-3xl font-semibold">Income &amp; fixed costs</h1>
        <p className="mt-2 text-muted-foreground">
          Optional. With them you see at once roughly how much is left each month; real spending makes it better.
        </p>
      </div>

      {forecast && forecast.left !== null && (
        <p className="rounded-xl border bg-secondary px-3 py-2">
          Left per month: <b>{money(forecast.left)}</b>
          {forecast.rough && <> · <Estimated label="rough until 3 months of data" /></>}
        </p>
      )}

      <section aria-label="Income" className="flex flex-col gap-4">
        <div>
          <h2 className="font-heading text-xl font-semibold">Income</h2>
          <p className={hint}>Only you can see it. It is stored encrypted and never leaves Finance.</p>
        </div>
        <ActionForm action={income} label="Monthly income" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="month" value="base" />
          <label className={label}>
            Usual monthly income (EUR)
            <input name="amount" inputMode="decimal" defaultValue={inc.base ?? ""} placeholder="e.g. 2500" className={`${field} w-40`} />
          </label>
          <SubmitButton className={primary}>Save</SubmitButton>
        </ActionForm>
        <ActionForm action={income} label="Income this month" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="month" value={current} />
          <label className={label}>
            Different in {currentName}? (EUR)
            <input name="amount" inputMode="decimal" defaultValue={inc.months[current] ?? ""} placeholder="e.g. 3000" className={`${field} w-40`} />
            <span className={hint}>Leave empty to use the usual income.</span>
          </label>
          <SubmitButton className={outline}>Save for {currentName}</SubmitButton>
        </ActionForm>
      </section>

      <section aria-label="Fixed costs" className="flex flex-col gap-4">
        <div>
          <h2 className="font-heading text-xl font-semibold">Fixed costs</h2>
          <p className={hint}>Rent, leasing, subscriptions. On their day they appear in Finance under “Fixed costs” and ask “Paid?”.</p>
        </div>
        <ActionForm action={recurring} label="Add a fixed cost" className="flex flex-wrap items-end gap-2">
          <label className={`${label} min-w-40 flex-1`}>
            Name
            <input name="name" required maxLength={100} placeholder="e.g. car leasing" className={field} />
          </label>
          <label className={label}>
            Amount
            <input name="amount" required inputMode="decimal" placeholder="350" className={`${field} w-28`} />
          </label>
          <label className={label}>
            Currency
            <input name="currency" defaultValue="EUR" maxLength={3} className={`${field} w-20 uppercase`} />
          </label>
          <label className={label}>
            Day of the month
            <input name="day" required inputMode="numeric" placeholder="1–31" className={`${field} w-24`} />
          </label>
          <SubmitButton className={primary}>Add</SubmitButton>
        </ActionForm>

        {costs.length > 0 && (
          <ul className="flex flex-col gap-2">
            {costs.map((r) => {
              const change = r.months[current];
              return (
                <li key={r.id} className="flex flex-col gap-2 rounded-2xl border bg-card px-4 py-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span>
                      <b>{r.name}</b> · on day {r.dayOfMonth} of every month
                    </span>
                    <b>
                      {money(r.amount, r.currency)}
                      {change?.skipped && <span className="ml-2 text-sm font-normal text-muted-foreground">skipped in {currentName}</span>}
                      {change?.amount != null && <span className="ml-2 text-sm font-normal text-muted-foreground">{money(change.amount, r.currency)} in {currentName}</span>}
                    </b>
                  </div>
                  <details>
                    <summary className="cursor-pointer text-sm text-muted-foreground">Different in {currentName} · remove</summary>
                    <ActionForm action={recurringMonth} label={`${r.name} in ${currentName}`} className="mt-2 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="month" value={current} />
                      <label className={label}>
                        Amount in {currentName}
                        <input name="amount" inputMode="decimal" defaultValue={change?.amount ?? ""} placeholder={String(r.amount)} className={`${field} w-32`} />
                      </label>
                      <label className="flex h-10 items-center gap-1.5 text-sm">
                        <input type="checkbox" name="skipped" defaultChecked={change?.skipped ?? false} /> skip {currentName}
                      </label>
                      <SubmitButton className={outline}>Save</SubmitButton>
                    </ActionForm>
                    <form action={removeRecurring} className="mt-2">
                      <input type="hidden" name="id" value={r.id} />
                      <SubmitButton className={outline}>Remove this fixed cost</SubmitButton>
                    </form>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
