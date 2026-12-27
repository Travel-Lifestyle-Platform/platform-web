import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { explain, getShopping, type Item, money } from "@/lib/platform";
import { add, bought, remove, snooze } from "./actions";

export const metadata: Metadata = { title: "Shopping · Lifestyle Platform" };

const primary = buttonVariants({ size: "sm", className: "rounded-full" });
const outline = buttonVariants({ size: "sm", variant: "outline", className: "rounded-full" });

export default function ShoppingPage() {
  return (
    <ProductPage>
      <RefreshOnFocus />
      <Shopping />
    </ProductPage>
  );
}

async function Shopping() {
  const session = await getSession();
  if (!session) return <SignInFirst what="Shopping" />;
  const page = await getShopping(session.accessToken);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading text-3xl font-semibold">Shopping</h1>
        <p className="mt-2 text-muted-foreground">Tick what you buy; the list learns how often you need each thing.</p>
      </div>

      <form action={add} aria-label="Add a product" className="flex flex-col gap-2 rounded-2xl border bg-card p-3 sm:flex-row">
        <label className="sr-only" htmlFor="name">Product</label>
        <input
          id="name"
          name="name"
          required
          maxLength={100}
          list="known-products"
          autoComplete="off"
          placeholder="Add a product, e.g. milk"
          className="h-10 rounded-full border bg-background px-4 sm:flex-1"
        />
        <label className="sr-only" htmlFor="note">Note</label>
        <input id="note" name="note" maxLength={200} placeholder="Note, e.g. 2 litres" className="h-10 rounded-full border bg-background px-4 sm:w-44" />
        <SubmitButton className={buttonVariants({ className: "h-10 rounded-full" })}>Add</SubmitButton>
        <datalist id="known-products">
          {page?.known.map((i) => <option key={i.id} value={i.name} />)}
        </datalist>
      </form>

      {!page ? (
        <Unreachable what="Shopping" />
      ) : (
        <>
          <Section title="On the list" empty="Nothing on the list.">
            {page.list.map((i) => (
              <Row key={i.id} item={i} detail={join(i.note, i.addedBy && `added by ${i.addedBy}`)}>
                <Act action={bought} id={i.id} className={primary}>Bought</Act>
                <Act action={remove} id={i.id} className={outline}>Remove</Act>
              </Row>
            ))}
          </Section>

          {page.suggested.length > 0 && (
            <Section title="Time to buy">
              {page.suggested.map((i) => (
                <Row key={i.id} item={i} detail={join(`${i.reason === "SOON" ? "Soon · " : ""}${explain(i)}`, boughtBy(i))}>
                  <form action={add}>
                    <input type="hidden" name="name" value={i.name} />
                    <SubmitButton className={primary}>Add to list</SubmitButton>
                  </form>
                  <Act action={snooze} id={i.id} className={outline}>Not now</Act>
                </Row>
              ))}
            </Section>
          )}

          {page.known.length > 0 && (
            <Section title="Bought before">
              {page.known.map((i) => (
                <Row key={i.id} item={i} detail={join(explain(i), boughtBy(i))}>
                  <form action={add}>
                    <input type="hidden" name="name" value={i.name} />
                    <SubmitButton className={outline}>Add</SubmitButton>
                  </form>
                </Row>
              ))}
            </Section>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, empty, children }: { title: string; empty?: string; children: React.ReactNode[] }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="font-heading text-xl font-semibold">{title}</h2>
      {children.length === 0 ? <p className="text-muted-foreground">{empty}</p> : <ul className="flex flex-col gap-2">{children}</ul>}
    </section>
  );
}

/** In a household of several, who added or last bought it (names come only when there is someone to tell apart). */
const boughtBy = (i: Item) => i.boughtBy && `last bought by ${i.boughtBy}`;
const join = (...parts: (string | null)[]) => parts.filter(Boolean).join(" · ") || null;

function Row({ item, detail, children }: { item: Item; detail: string | null; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3">
      <div className="min-w-0">
        <p className="font-medium">{item.name}</p>
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
        <PriceTag item={item} />
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </li>
  );
}

/** A generic price is orientational (yellow marker); the person's own price (receipt or typed) is shown plainly. */
function PriceTag({ item }: { item: Item }) {
  return (
    <a href={`/shopping/price/${item.id}`} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
      {item.price ? (
        <>
          ≈ {money(item.price.amount, item.price.currency)}{" "}
          {item.price.source === "GENERIC" ? <span className="text-warning" title="Orientational price">⚠</span> : <span>· {item.price.source === "RECEIPT" ? "from your receipt" : "your price"}</span>}
        </>
      ) : (
        "price?"
      )}
    </a>
  );
}

function Act({ action, id, className, children }: { action: (form: FormData) => Promise<void>; id: string; className: string; children: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton className={className}>{children}</SubmitButton>
    </form>
  );
}
