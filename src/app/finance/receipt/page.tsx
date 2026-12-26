import type { Metadata } from "next";
import { ProductPage, SignInFirst } from "@/components/product-page";
import { getSession } from "@/lib/auth";
import { Scanner } from "./scanner";

export const metadata: Metadata = { title: "Scan a receipt · Finance · Lifestyle Platform" };

export default function ReceiptPage() {
  return (
    <ProductPage>
      <Receipt />
    </ProductPage>
  );
}

async function Receipt() {
  if (!(await getSession())) return <SignInFirst what="Finance" />;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <a href="/finance" className="text-sm text-muted-foreground">← Finance</a>
        <h1 className="font-heading text-3xl font-semibold">Scan a receipt</h1>
        <p className="mt-2 text-muted-foreground">
          The real receipt replaces the estimated shopping around its time, and Shopping learns your prices.
        </p>
      </div>
      <Scanner />
    </div>
  );
}
