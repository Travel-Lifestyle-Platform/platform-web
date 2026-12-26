import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteNav } from "@/components/landing/site-nav";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { daysLeft, getMe, getPeople } from "@/lib/platform";
import { Account } from "../account";
import { block, extend, remove, unblock } from "./actions";
import { SubmitButton } from "@/components/ui/submit-button";

export const metadata: Metadata = { title: "People · Lifestyle Platform" };

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function PeoplePage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteNav
        account={
          <Suspense fallback={null}>
            <Account />
          </Suspense>
        }
      />
      <main className="mx-auto w-full max-w-[900px] px-4 pt-12 pb-16 sm:px-6">
        {/* Everything, the heading included, waits for the owner check: others see only "not found". */}
        <Suspense fallback={null}>
          <PeopleList />
        </Suspense>
      </main>
    </div>
  );
}

async function PeopleList() {
  const session = await getSession();
  const me = session && (await getMe(session.accessToken));
  // Only the owner may see this page; everyone else gets a plain 404, not a hint that it exists.
  if (!session || !me?.owner) notFound();
  const people = (await getPeople(session.accessToken)) ?? [];

  return (
    <>
      <h1 className="font-heading text-3xl font-semibold">People</h1>
      <p className="mt-2 text-muted-foreground">
        Everyone gets 6 months of access. After the end it keeps working for 7
        more days, then it is blocked. Data stays until you delete the person.
      </p>
      <ul className="mt-8 flex flex-col gap-3">
        {people.map((p) => {
          const left = daysLeft(p.accessUntil);
          return (
            <li
              key={p.identityId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3"
            >
              <div>
                <p className="font-medium">
                  {p.displayName ?? "Unnamed"}
                  {p.owner && (
                    <span className="ml-2 text-sm text-muted-foreground">
                      you · no end
                    </span>
                  )}
                </p>
                {!p.owner && p.accessUntil && (
                  <p className="text-sm text-muted-foreground">
                    {p.status === "SUSPENDED" ? "Blocked · " : ""}
                    until {DATE.format(new Date(p.accessUntil))}
                    {left !== null && left >= 0 && p.status !== "SUSPENDED"
                      ? ` · ${left} day${left === 1 ? "" : "s"} left`
                      : ""}
                  </p>
                )}
              </div>
              {!p.owner && (
                <div className="flex flex-wrap items-center gap-2">
                  {p.status === "SUSPENDED" && left !== null && left > 0 ? (
                    // Blocked by hand, end still ahead: just let them back in.
                    <form action={unblock}>
                      <input type="hidden" name="id" value={p.identityId} />
                      <SubmitButton
                        className={buttonVariants({
                          size: "sm",
                          className: "rounded-full",
                        })}
                      >
                        Unblock
                      </SubmitButton>
                    </form>
                  ) : (
                    <form action={extend}>
                      <input type="hidden" name="id" value={p.identityId} />
                      <SubmitButton
                        className={buttonVariants({
                          size: "sm",
                          className: "rounded-full",
                        })}
                      >
                        {p.status === "SUSPENDED"
                          ? "Unblock + 6 months"
                          : "Extend 6 months"}
                      </SubmitButton>
                    </form>
                  )}
                  {p.status !== "SUSPENDED" && (
                    <form action={block}>
                      <input type="hidden" name="id" value={p.identityId} />
                      <SubmitButton
                        className={buttonVariants({
                          size: "sm",
                          variant: "outline",
                          className: "rounded-full",
                        })}
                      >
                        Block now
                      </SubmitButton>
                    </form>
                  )}
                  {/* Two steps without JS: open, then confirm. */}
                  <details className="relative">
                    <summary
                      className={buttonVariants({
                        size: "sm",
                        variant: "outline",
                        className:
                          "cursor-pointer list-none rounded-full text-destructive",
                      })}
                    >
                      Delete…
                    </summary>
                    <form
                      action={remove}
                      className="absolute right-0 z-10 mt-2 w-64 rounded-xl border bg-popover p-3 text-sm shadow-lg"
                    >
                      <input type="hidden" name="id" value={p.identityId} />
                      <p>
                        Delete {p.displayName ?? "this person"} and all their
                        data? This cannot be undone. Their Food, Shopping and
                        Finance data goes within a minute.
                      </p>
                      <SubmitButton
                        className={buttonVariants({
                          size: "sm",
                          variant: "destructive",
                          className: "mt-2 rounded-full",
                        })}
                      >
                        Yes, delete
                      </SubmitButton>
                    </form>
                  </details>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
