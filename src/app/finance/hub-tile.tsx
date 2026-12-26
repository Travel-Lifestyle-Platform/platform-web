import { DemoMoney } from "@/components/landing/hub";
import { getSession } from "@/lib/auth";
import { getExpenses, getMonth, money } from "@/lib/platform";
import { Bell, Estimated, PaidPrompts, QuickAdd, Spent, when } from "./parts";

/** The Hub's money tile: the signed-in person's month, what still needs an answer, and quick-add; visitors see the demo. */
export async function FinanceHub() {
  const session = await getSession();
  if (!session) return <DemoMoney />;
  const [month, expenses] = await Promise.all([getMonth(session.accessToken), getExpenses(session.accessToken)]);
  return (
    <div role="region" className="flex flex-[1_1_250px] flex-col gap-2.5" aria-label="Your money">
      {!month || !expenses ? (
        <p className="rounded-xl border border-dashed px-3 py-2.5 text-sm text-muted-foreground">Finance cannot be reached right now.</p>
      ) : (
        <>
          <Spent month={month} />
          <Bell missing={month.missing} />
          <PaidPrompts paid={month.paid} />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Latest expenses</span>
            {expenses.slice(0, 3).map((e) => (
              <div key={e.id} className="flex justify-between gap-3 rounded-[10px] bg-secondary px-3 py-2 text-sm">
                <span className="min-w-0 truncate">{e.note}{e.status === "ESTIMATED" && <> <Estimated label="" /></>}</span>
                <span className="flex gap-3"><span className="text-muted-foreground">{when(e)}</span><b>{money(e.amount, e.currency)}</b></span>
              </div>
            ))}
          </div>
        </>
      )}
      <QuickAdd />
      <a href="/finance" className="text-sm font-medium underline underline-offset-4">Open Finance →</a>
    </div>
  );
}
