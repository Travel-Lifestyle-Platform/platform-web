import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { getMe } from "@/lib/platform";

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
  return (
    <div className="flex items-center gap-2.5 text-sm whitespace-nowrap">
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
