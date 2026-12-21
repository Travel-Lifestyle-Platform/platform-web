import { cacheLife } from "next/cache";
import { getShipped } from "./shipped";

export type Check = { name: string; ok: boolean; detail: string };

export const CHECK_NAMES = ["Web app", "Sign-in", "Release notes"] as const;

export function discoveryUrl(issuer: string) {
  return new URL(".well-known/openid-configuration", issuer.endsWith("/") ? issuer : `${issuer}/`).toString();
}

export async function probe(name: string, url: string): Promise<Check> {
  const start = performance.now();
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(3000), headers: { Accept: "application/json" } });
    const ms = Math.round(performance.now() - start);
    return res.ok ? { name, ok: true, detail: `${ms} ms` } : { name, ok: false, detail: `HTTP ${res.status}` };
  } catch {
    return { name, ok: false, detail: "no answer" };
  }
}

/** Live checks for the public status; cached for a minute so visitors never hammer the dependencies. */
export async function runChecks(): Promise<{ checks: Check[]; at: string }> {
  "use cache";
  cacheLife("minutes");
  const issuer = process.env.OIDC_ISSUER;
  const [web, signIn, notes] = CHECK_NAMES;
  const checks = await Promise.all([
    Promise.resolve<Check>({ name: web, ok: true, detail: "serving this page" }),
    issuer ? probe(signIn, discoveryUrl(issuer)) : Promise.resolve<Check>({ name: signIn, ok: false, detail: "not configured" }),
    // Reuses the hourly-cached release notes: a call per minute would exceed GitHub's 60/hour anonymous limit.
    getShipped().then((s): Check => ({ name: notes, ok: s !== null, detail: s ? "up to date" : "no answer" })),
  ]);
  const at = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
  return { checks, at };
}
