import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { days, type Dish, getKitchen, ingredientsText, type Level } from "@/lib/platform";
import { cooked, remove, save, shop } from "./actions";

export const metadata: Metadata = { title: "Food · Lifestyle Platform" };

const primary = buttonVariants({ size: "sm", className: "rounded-full" });
const outline = buttonVariants({ size: "sm", variant: "outline", className: "rounded-full" });

const LEVEL: Record<Level, { text: string; dot: string }> = {
  PLENTY: { text: "Plenty", dot: "bg-emerald-500" },
  LITTLE: { text: "A little left", dot: "bg-amber-500" },
  OUT: { text: "Probably out", dot: "bg-muted-foreground/50" },
};

export default function FoodPage() {
  return (
    <ProductPage>
      <RefreshOnFocus />
      <Food />
    </ProductPage>
  );
}

async function Food() {
  const session = await getSession();
  if (!session) return <SignInFirst what="Food" />;
  const page = await getKitchen(session.accessToken);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="font-heading text-3xl font-semibold">Food</h1>
        <p className="mt-2 text-muted-foreground">What is probably at home, and what you can cook with it.</p>
      </div>

      {!page ? (
        <Unreachable what="Food" />
      ) : (
        <>
          <section aria-label="Fridge" className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-xl font-semibold">Fridge</h2>
              <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground" title="Estimated by simple rules from what you buy, not by a model">
                AI · estimated
              </span>
            </div>
            {page.fridge.length === 0 ? (
              <p className="text-muted-foreground">Empty for now. A product shows up here once you have bought it twice, or bought it for a recipe.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {page.fridge.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">{s.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {s.daysSince === 0 ? "bought today" : `bought ${days(s.daysSince)} ago`}
                        {s.rhythmDays !== null && ` · lasts about ${days(s.rhythmDays)}`}
                      </p>
                    </div>
                    <span className="flex items-center gap-1.5 text-sm whitespace-nowrap">
                      <span className={`size-2.5 rounded-full ${LEVEL[s.level].dot}`} aria-hidden />
                      {LEVEL[s.level].text}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Recipes" className="flex flex-col gap-3">
            <h2 className="font-heading text-xl font-semibold">Recipes</h2>
            {page.recipes.length === 0 && <p className="text-muted-foreground">No recipes yet.</p>}
            <ul className="flex flex-col gap-3">
              {page.recipes.map((r) => (
                <Recipe key={r.id} dish={r} />
              ))}
            </ul>
            <details className="rounded-2xl border bg-card p-4">
              <summary className="cursor-pointer font-medium">New recipe</summary>
              <RecipeForm />
            </details>
            <div className="flex flex-wrap gap-2" aria-label="Coming later">
              <button type="button" disabled className={outline} title="Paused for now">Import by link · later</button>
              <button type="button" disabled className={outline} title="Paused for now">Suggest from the fridge · later</button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Recipe({ dish }: { dish: Dish }) {
  const toBuy = dish.ingredients.filter((i) => !i.have && !i.onList).length;
  return (
    <li className="flex flex-col gap-3 rounded-2xl border bg-card px-4 py-3">
      <p className="font-medium">{dish.name}</p>
      <ul className="flex flex-wrap gap-1.5" aria-label={`Ingredients of ${dish.name}`}>
        {dish.ingredients.map((i, n) => (
          <li
            key={n}
            className={
              i.have
                ? "rounded-full border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-1 text-sm text-emerald-700 dark:text-emerald-300"
                : "rounded-full border bg-secondary px-2.5 py-1 text-sm text-muted-foreground"
            }
          >
            {i.name}
            {i.amount && ` · ${i.amount}`}
            <span className="sr-only">{i.have ? " (at home)" : " (missing)"}</span>
            {!i.have && i.onList && " · on the list"}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {toBuy > 0 && (
          <form action={shop}>
            <input type="hidden" name="id" value={dish.id} />
            <SubmitButton className={primary}>{`Add ${toBuy} missing to the shopping list`}</SubmitButton>
          </form>
        )}
        <form action={cooked}>
          <input type="hidden" name="id" value={dish.id} />
          <SubmitButton className={outline}>Cooked</SubmitButton>
        </form>
        <details className="w-full sm:w-auto">
          <summary className={`${outline} cursor-pointer list-none`}>Edit</summary>
          <RecipeForm dish={dish} />
        </details>
        {/* Two steps without JS: open, then confirm. */}
        <details className="relative">
          <summary className={`${outline} cursor-pointer list-none text-destructive`}>Delete…</summary>
          <form action={remove} className="absolute z-10 mt-2 w-60 rounded-xl border bg-popover p-3 text-sm shadow-lg">
            <input type="hidden" name="id" value={dish.id} />
            <p>Delete {dish.name}?</p>
            <SubmitButton className={buttonVariants({ size: "sm", variant: "destructive", className: "mt-2 rounded-full" })}>Yes, delete</SubmitButton>
          </form>
        </details>
      </div>
    </li>
  );
}

function RecipeForm({ dish }: { dish?: Dish }) {
  const prefix = dish ? `edit-${dish.id}` : "new";
  return (
    <form action={save} className="mt-3 flex flex-col gap-2">
      {dish && <input type="hidden" name="id" value={dish.id} />}
      <label htmlFor={`${prefix}-name`} className="text-sm font-medium">Name</label>
      <input id={`${prefix}-name`} name="name" required maxLength={100} defaultValue={dish?.name} className="h-10 rounded-full border bg-background px-4" />
      <label htmlFor={`${prefix}-ingredients`} className="text-sm font-medium">Ingredients · one per line, amount after a comma</label>
      <textarea
        id={`${prefix}-ingredients`}
        name="ingredients"
        required
        rows={5}
        maxLength={5000}
        defaultValue={dish ? ingredientsText(dish.ingredients) : undefined}
        placeholder={"Eggs, 3\nCheese, 50 g\nSalt"}
        className="rounded-2xl border bg-background px-4 py-2"
      />
      <SubmitButton className={buttonVariants({ className: "self-start rounded-full" })}>{dish ? "Save" : "Add recipe"}</SubmitButton>
    </form>
  );
}
