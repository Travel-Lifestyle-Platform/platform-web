import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { getMe } from "@/lib/platform";

export async function Account() {
  const session = await getSession();
  if (!session) {
    return (
      <a href="/api/auth/login" className={buttonVariants()}>
        Sign in
      </a>
    );
  }
  const me = await getMe(session.accessToken);
  return (
    <div className="flex flex-col items-center gap-3">
      <p>Signed in as {me?.displayName ?? "you"}</p>
      <a href="/api/auth/logout" className={buttonVariants({ variant: "outline" })}>
        Sign out
      </a>
    </div>
  );
}
