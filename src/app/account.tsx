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
      {me?.owner && (
        <a href="/people" className="text-muted-foreground hover:text-foreground">
          People
        </a>
      )}
      <span className="hidden max-w-[16ch] truncate text-muted-foreground sm:inline" title={me?.displayName ?? undefined}>
        <span className="sr-only">Signed in as </span>
        {me?.displayName ?? "Signed in"}
      </span>
      <a href="/api/auth/logout" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>
        Sign out
      </a>
    </div>
  );
}
