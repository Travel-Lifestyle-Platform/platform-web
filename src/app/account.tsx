import { Plane, ShoppingCart, UserRound, Users, Utensils, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { daysLeft, getMe } from "@/lib/platform";

export async function Account() {
  const session = await getSession();
  if (!session) {
    return (
      <a href="/api/auth/login" className={buttonVariants({ className: "rounded-full" })}>
        Sign in
      </a>
    );
  }
  const me = await getMe(session.accessToken);
  const left = me && !me.owner ? daysLeft(me.accessUntil) : null;
  return (
    <div className="flex items-center gap-2.5 text-sm whitespace-nowrap">
      {left !== null && left <= 14 && (
        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-600 dark:text-amber-300" role="status">
          Access ends {left <= 0 ? "now" : `in ${left} day${left === 1 ? "" : "s"}`} · ask the owner to extend it
        </span>
      )}
      <a href="/shopping" className="flex items-center gap-1 text-muted-foreground hover:text-foreground" title="Shopping">
        <ShoppingCart className="size-4" aria-hidden />
        <span className="sr-only lg:not-sr-only">Shopping</span>
      </a>
      <a href="/food" className="flex items-center gap-1 text-muted-foreground hover:text-foreground" title="Food">
        <Utensils className="size-4" aria-hidden />
        <span className="sr-only lg:not-sr-only">Food</span>
      </a>
      <a href="/finance" className="flex items-center gap-1 text-muted-foreground hover:text-foreground" title="Finance">
        <Wallet className="size-4" aria-hidden />
        <span className="sr-only lg:not-sr-only">Finance</span>
      </a>
      <a href="/travel" className="flex items-center gap-1 text-muted-foreground hover:text-foreground" title="Travel">
        <Plane className="size-4" aria-hidden />
        <span className="sr-only lg:not-sr-only">Travel</span>
      </a>
      {me?.owner && (
        <a href="/people" className="flex items-center gap-1 text-muted-foreground hover:text-foreground" title="People">
          <Users className="size-4" aria-hidden />
          <span className="sr-only lg:not-sr-only">People</span>
        </a>
      )}
      <a href="/profile" className="flex items-center gap-1 text-muted-foreground hover:text-foreground" title="Profile and notifications">
        <UserRound className="size-4 sm:hidden" aria-hidden />
        <span className="sr-only sm:not-sr-only sm:max-w-[16ch] sm:truncate">
          <span className="sr-only">Profile of </span>
          {me?.displayName ?? "Profile"}
        </span>
      </a>
      <a href="/api/auth/logout" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>
        Sign out
      </a>
    </div>
  );
}
