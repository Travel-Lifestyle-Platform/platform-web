import { Suspense } from "react";
import { Account } from "./account";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Lifestyle Platform</h1>
      <p className="max-w-md text-muted-foreground">
        Food, shopping, finance and travel — coming together, one release at a time.
      </p>
      <Suspense fallback={null}>
        <Account />
      </Suspense>
    </main>
  );
}
