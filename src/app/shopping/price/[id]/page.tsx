import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { getPriceChoice, money } from "@/lib/platform";
import { price } from "../../actions";

export const metadata: Metadata = { title: "Price · Shopping · Lifestyle Platform" };

/** "кисело мляко здравец 3.6%, р 500 гр." → "Кисело мляко здравец 3.6%, р 500 гр." */
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const primary = buttonVariants({ size: "sm", className: "rounded-full" });
const outline = buttonVariants({ size: "sm", variant: "outline", className: "rounded-full" });

export default function PricePage({ params }: PageProps<"/shopping/price/[id]">) {
  return (
    <ProductPage>
      <Price params={params} />
    </ProductPage>
  );
}

async function Price({ params }: Pick<PageProps<"/shopping/price/[id]">, "params">) {
  const session = await getSession();
  if (!session) return <SignInFirst what="Shopping" />;
  const { id } = await params;
  const choice = await getPriceChoice(session.accessToken, id);
  if (!choice) return <Unreachable what="Shopping" />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <a href="/shopping" className="text-sm text-muted-foreground">← Shopping</a>
        <h1 className="font-heading text-3xl font-semibold">Price of {choice.name}</h1>
        <p className="mt-2 text-muted-foreground">
          Now: {choice.price ? <b>{money(choice.price.amount, choice.price.currency)}</b> : "unknown"}
          {choice.price?.source === "GENERIC" && " — a typical price in Bulgarian shops (kolkostruva.bg), orientational only."}
          {choice.price?.source === "RECEIPT" && " — from your last receipt."}
          {choice.price?.source === "MINE" && " — the price you entered."}
        </p>
      </div>

      {choice.options.length > 0 && (
        <section aria-label="Typical products" className="flex flex-col gap-2">
          <h2 className="font-heading text-xl font-semibold">Which of these is closest to your {choice.name}?</h2>
          <p className="text-sm text-muted-foreground">Typical products in Bulgarian shops, with their usual price.</p>
          <ul className="flex flex-col gap-2">
            {choice.options.map((o) => (
              <li key={o.category} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card px-4 py-3">
                <span>{sentence(o.sample)} · <b>{money(o.median)}</b></span>
                <form action={price}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="category" value={o.category} />
                  <SubmitButton className={choice.category === o.category ? primary : outline}>
                    {choice.category === o.category ? "Chosen" : "Use this"}
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form action={price} aria-label="My price" className="flex flex-wrap gap-2">
        <input type="hidden" name="id" value={id} />
        <label className="sr-only" htmlFor="amount">My price in EUR</label>
        <input id="amount" name="amount" inputMode="decimal" required placeholder="my price, EUR" className="h-10 w-40 rounded-full border bg-background px-4" />
        <SubmitButton className={primary}>Use my price</SubmitButton>
      </form>
      <form action={price}>
        <input type="hidden" name="id" value={id} />
        <SubmitButton className={outline}>Back to the automatic price</SubmitButton>
      </form>
    </div>
  );
}
