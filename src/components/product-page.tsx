import { type ReactNode, Suspense } from "react";
import { Account } from "@/app/account";
import { SiteNav } from "@/components/landing/site-nav";
import { buttonVariants } from "@/components/ui/button";

/** Frame of a signed-in product page (Shopping, Food): the same top bar, a narrow column, content streamed in. */
export function ProductPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteNav
        account={
          <Suspense fallback={null}>
            <Account />
          </Suspense>
        }
      />
      <main className="mx-auto w-full max-w-[720px] px-4 pt-10 pb-16 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

export function SignInFirst({ what }: { what: string }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="font-heading text-3xl font-semibold">{what}</h1>
      <p className="text-muted-foreground">Sign in to use {what}. The platform is invite only.</p>
      <a href="/api/auth/login" className={buttonVariants({ className: "rounded-full" })}>
        Sign in
      </a>
    </div>
  );
}

export function Unreachable({ what }: { what: string }) {
  return (
    <p role="alert" className="rounded-xl border border-dashed px-3 py-2.5 text-muted-foreground">
      {what} cannot be reached right now. Try again in a minute.
    </p>
  );
}
