import { DemoMoney } from "@/components/landing/hub";
import { getSession } from "@/lib/auth";
import { getCards, getExpenses, getMonth, getTravel, money } from "@/lib/platform";
import { dismiss } from "../hub-actions";
import { Bell, Estimated, PaidPrompts, QuickAdd, Spent, when } from "./parts";

/** The Hub's money tile: the signed-in person's month, what still needs an answer, and quick-add; visitors see the demo. */
/** The Hub's header note: visitors see sample data; a signed-in person sees their own, so nothing is said. */
export async function HubLabel() {
  if (await getSession()) return null;
  return <span className="text-xs text-muted-foreground">sample data · demo household</span>;
}

export async function FinanceHub() {
  const session = await getSession();
  if (!session) return <DemoMoney />;
  const [month, expenses, cards, travel] = await Promise.all([
    getMonth(session.accessToken), getExpenses(session.accessToken), getCards(session.accessToken), getTravel(session.accessToken),
  ]);
  const goal = travel?.goals[0];
  const saved = goal && goal.cost.total > 0 ? Math.min(1, goal.saved / goal.cost.total) : 0;
  return (
    <div role="region" className="flex flex-[1_1_250px] flex-col gap-2.5" aria-label="Your money">
      {cards && cards.length > 0 && (
        <ul aria-label="For you" className="flex flex-col gap-1.5">
          {cards.slice(0, 4).map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-2 rounded-xl border bg-secondary px-3 py-2 text-sm">
              <a href={c.url ?? "/"} className="min-w-0">{c.text}</a>
              <form action={dismiss}>
                <input type="hidden" name="id" value={c.id} />
                <button className="text-muted-foreground hover:text-foreground" aria-label={`Dismiss: ${c.text}`}>✕</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {goal && (
        <a href="/travel" className="flex items-center gap-3.5 rounded-[20px] border border-travel/30 bg-travel/10 p-4">
          <svg width="58" height="58" viewBox="0 0 76 76" role="img" aria-label={`${goal.city}: ${Math.round(saved * 100)} percent put aside`}>
            <circle cx="38" cy="38" r="30" fill="none" className="stroke-border" strokeWidth="9" />
            <circle cx="38" cy="38" r="30" fill="none" className="stroke-travel" strokeWidth="9" strokeLinecap="round"
              strokeDasharray={`${(saved * 188.5).toFixed(1)} 189`} transform="rotate(-90 38 38)" />
          </svg>
          <span className="flex flex-col">
            <span className="text-xs text-travel">First goal · {goal.city}</span>
            <span className="font-heading text-2xl leading-tight font-semibold">{money(Math.max(0, goal.cost.total - goal.saved))}</span>
            <span className="text-xs text-muted-foreground">
              still to put aside · {goal.now ? "you can go" : goal.months === null ? "add income to see when" : `~${goal.months} ${goal.months === 1 ? "month" : "months"}`}
            </span>
          </span>
        </a>
      )}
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
