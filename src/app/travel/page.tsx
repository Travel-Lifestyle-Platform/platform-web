import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { getCountries, getTravel, type Goal, money, monthName } from "@/lib/platform";
import { ActionForm } from "../finance/action-form";
import { Estimated, field, outline, primary, Select } from "../finance/parts";
import { addGoal, answer, move, putAside, remove, share, tickets } from "./actions";

export const metadata: Metadata = { title: "Travel · Lifestyle Platform" };

const label = "flex flex-col gap-1 text-sm";
const MONTHS = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function TravelPage() {
  return (
    <ProductPage>
      <Travel />
    </ProductPage>
  );
}

async function Travel() {
  const session = await getSession();
  if (!session) return <SignInFirst what="Travel" />;
  const [page, countries] = await Promise.all([getTravel(session.accessToken), getCountries(session.accessToken)]);
  if (!page || !countries) return <Unreachable what="Travel" />;
  const ids = page.goals.map((g) => g.id);
  const firstMonth = new Date();
  const minMonth = `${firstMonth.getFullYear()}-${String(firstMonth.getMonth() + 1).padStart(2, "0")}`;
  const goNowGoal = page.goNow && page.goals.find((g) => g.id === page.goNow!.goal);
  const insteadOf = page.goNow && page.goals.find((g) => g.id === page.goNow!.insteadOf);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading text-3xl font-semibold">Travel</h1>
        <p className="mt-2 text-muted-foreground">
          Turn “Rome in May” into a plan: a rough cost, when you can afford it, and reminders to book and to pack.
        </p>
      </div>

      {page.leftPerMonth === null ? (
        <p className="rounded-xl border bg-secondary px-3 py-2 text-sm">
          To see when you can afford a trip, add your income in <a href="/finance/plan" className="underline">Finance → Income &amp; fixed costs</a>.
        </p>
      ) : (
        <p className="rounded-xl border bg-secondary px-3 py-2 text-sm">
          You can put aside about <b>{money(page.leftPerMonth)}</b> a month (from Finance). Goals are funded in the order below.
        </p>
      )}

      {page.invitations.map((i) => (
        <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-travel/40 bg-travel/10 px-3 py-2 text-sm">
          <span>
            You are invited to save together for <b>{i.city}</b>, {i.countryName} ({monthName(i.month)}).
          </span>
          <span className="flex gap-2">
            {["accept", "decline"].map((a) => (
              <form key={a} action={answer}>
                <input type="hidden" name="id" value={i.id} />
                <input type="hidden" name="answer" value={a} />
                <SubmitButton className={a === "accept" ? primary : outline}>{a === "accept" ? "Join" : "No, thanks"}</SubmitButton>
              </form>
            ))}
          </span>
        </div>
      ))}

      {goNowGoal && insteadOf && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-finance/40 bg-finance/10 px-3 py-2 text-sm">
          <span>
            You can afford <b>{goNowGoal.city}</b> now — go now and leave <b>{insteadOf.city}</b> for later?
          </span>
          <form action={move}>
            <input type="hidden" name="order" value={[goNowGoal.id, ...ids.filter((id) => id !== goNowGoal.id)].join(",")} />
            <SubmitButton className={primary}>Yes, {goNowGoal.city} first</SubmitButton>
          </form>
        </div>
      )}

      <section aria-label="Goals" className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">Your trips</h2>
        {page.goals.length === 0 ? (
          <p className="text-muted-foreground">No trips yet. Add the first one below.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {page.goals.map((g, i) => <GoalRow key={g.id} goal={g} index={i} ids={ids} />)}
          </ul>
        )}
      </section>

      <section aria-label="New trip" className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">New trip</h2>
        <ActionForm action={addGoal} label="Add a trip" className="flex flex-wrap items-end gap-2">
          <label className={`${label} min-w-36 flex-1`}>
            City
            <input name="city" required maxLength={100} placeholder="e.g. Rome" className={field} />
          </label>
          <label className={label}>
            Country
            <Select name="country" required defaultValue="">
              <option value="" disabled>Choose…</option>
              {countries.filter((c) => c.code !== "BG").map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </Select>
          </label>
          <label className={label}>
            Month
            <input name="month" type="month" required min={minMonth} className={field} />
          </label>
          <label className={label}>
            Start date (optional)
            <input name="startDate" type="date" className={field} />
          </label>
          <label className={label}>
            Nights
            <input name="nights" required inputMode="numeric" defaultValue="5" className={`${field} w-20`} />
          </label>
          <label className={label}>
            Travellers
            <input name="travellers" required inputMode="numeric" defaultValue="2" className={`${field} w-20`} />
          </label>
          <label className={label}>
            How
            <Select name="mode" defaultValue="PLANE">
              <option value="PLANE">By plane</option>
              <option value="CAR">By car</option>
            </Select>
          </label>
          <label className={label}>
            From
            <input name="origin" maxLength={100} defaultValue="Sofia" className={`${field} w-32`} />
          </label>
          <SubmitButton className={primary}>Add trip</SubmitButton>
        </ActionForm>
        <p className="text-xs text-muted-foreground">
          Costs are rough averages per country, not offers: orientational only. A start date lets us send the weather a week before.
        </p>
      </section>
    </div>
  );
}

function GoalRow({ goal: g, index, ids }: { goal: Goal; index: number; ids: string[] }) {
  const swap = (a: number, b: number) => {
    const order = [...ids];
    [order[a], order[b]] = [order[b], order[a]];
    return order.join(",");
  };
  const progress = g.cost.total > 0 ? Math.min(100, Math.round((g.saved / g.cost.total) * 100)) : 0;
  const parts = [
    g.cost.flights > 0 && `${g.tickets !== null ? "tickets" : "flights"} ${money(g.cost.flights)}`,
    `stay ${money(g.cost.stay)}`,
    `food ${money(g.cost.food)}`,
    g.cost.fuel > 0 && `fuel ${money(g.cost.fuel)}`,
    g.cost.vignettes > 0 && `road charges ${money(g.cost.vignettes)}`,
    g.cost.ferry > 0 && `ferry ${money(g.cost.ferry)}`,
  ].filter(Boolean);

  return (
    <li className="flex flex-col gap-2 rounded-2xl border bg-card px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">
            {index + 1}. {g.city}, {g.countryName}
          </p>
          <p className="text-sm text-muted-foreground">
            {monthName(g.month)} · {g.nights} {g.nights === 1 ? "night" : "nights"} · {g.travellers} {g.travellers === 1 ? "person" : "people"} · {g.mode === "CAR" ? "by car" : "by plane"}
            {g.members > 1 && <> · shared with {g.members - 1}</>}
          </p>
        </div>
        <div className="text-right">
          <b>{money(g.cost.total)}</b> <Estimated label="" />
          <p className="text-xs text-muted-foreground">
            {g.now ? "covered — you can go" : g.months === null ? "add income in Finance to see when" : g.months <= 1 ? "affordable next month" : `affordable in ~${g.months} months`}
          </p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {parts.join(" · ")}
        {g.cost.km === 0 && <> · <span className="text-warning">distance unknown — check the city name</span></>}
        {g.cost.km !== null && g.cost.km > 0 && <> · {g.cost.km} km each way{g.cost.straightLine && " (straight line × 1.3)"}</>}
        {g.bestMonth && <> · best by weather: {MONTHS[g.bestMonth]}</>}
      </p>
      <div className="flex flex-col gap-1">
        <div className="h-1.5 rounded-full bg-border">
          <div className="h-1.5 rounded-full bg-travel" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-xs text-muted-foreground">
          {money(g.saved)} of {money(g.cost.total)} put aside{g.members > 1 && <> · yours: {money(g.mine)} (only you see it)</>}
        </span>
      </div>
      <details>
        <summary className="cursor-pointer text-sm text-muted-foreground">Put aside · tickets · share · order</summary>
        <div className="mt-2 flex flex-col gap-2">
          <ActionForm action={putAside} label={`Put aside for ${g.city}`} className="flex flex-wrap gap-2">
            <input type="hidden" name="id" value={g.id} />
            <label className="sr-only" htmlFor={`aside-${g.id}`}>Amount put aside</label>
            <input id={`aside-${g.id}`} name="amount" inputMode="decimal" placeholder="e.g. 100" className={`${field} w-32`} />
            <SubmitButton className={outline}>Put aside</SubmitButton>
          </ActionForm>
          {g.owner && g.mode === "PLANE" && (
            <ActionForm action={tickets} label={`Tickets for ${g.city}`} className="flex flex-wrap gap-2">
              <input type="hidden" name="id" value={g.id} />
              <label className="sr-only" htmlFor={`tickets-${g.id}`}>What the tickets cost</label>
              <input id={`tickets-${g.id}`} name="amount" inputMode="decimal" defaultValue={g.tickets ?? ""} placeholder="tickets bought for…" className={`${field} w-44`} />
              <SubmitButton className={outline}>Save tickets</SubmitButton>
            </ActionForm>
          )}
          {g.owner && (
            <ActionForm action={share} label={`Share ${g.city}`} className="flex flex-wrap gap-2">
              <input type="hidden" name="id" value={g.id} />
              <label className="sr-only" htmlFor={`share-${g.id}`}>Email of the person to save with</label>
              <input id={`share-${g.id}`} name="email" type="email" required placeholder="save together with (email)" className={`${field} min-w-0 flex-1`} />
              <SubmitButton className={outline}>Invite</SubmitButton>
            </ActionForm>
          )}
          <div className="flex flex-wrap gap-2">
            {index > 0 && (
              <form action={move}>
                <input type="hidden" name="order" value={swap(index, index - 1)} />
                <SubmitButton className={outline}>↑ Earlier</SubmitButton>
              </form>
            )}
            {index < ids.length - 1 && (
              <form action={move}>
                <input type="hidden" name="order" value={swap(index, index + 1)} />
                <SubmitButton className={outline}>↓ Later</SubmitButton>
              </form>
            )}
            <form action={remove}>
              <input type="hidden" name="id" value={g.id} />
              <SubmitButton className={outline}>{g.owner ? "Delete trip" : "Leave trip"}</SubmitButton>
            </form>
          </div>
        </div>
      </details>
    </li>
  );
}
