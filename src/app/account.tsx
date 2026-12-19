import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth";

export async function Account() {
  const session = await getSession();
  if (!session) {
    return (
      <a href="/api/auth/login" className={buttonVariants()}>
        Sign in
      </a>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <p>Signed in as {session.name ?? session.email ?? "you"}</p>
      <a href="/api/auth/logout" className={buttonVariants({ variant: "outline" })}>
        Sign out
      </a>
    </div>
  );
}
