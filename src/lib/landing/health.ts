import { cacheLife } from "next/cache";

export type Check = { name: string; ok: boolean; detail: string };

export function discoveryUrl(issuer: string) {
  return new URL(".well-known/openid-configuration", issuer.endsWith("/") ? issuer : `${issuer}/`).toString();
}

async function probe(name: string, url: string): Promise<Check> {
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
  const checks = await Promise.all([
    Promise.resolve<Check>({ name: "Web app", ok: true, detail: "serving this page" }),
    issuer ? probe("Sign-in", discoveryUrl(issuer)) : Promise.resolve<Check>({ name: "Sign-in", ok: false, detail: "not configured" }),
    probe("Release notes", "https://api.github.com/repos/Travel-Lifestyle-Platform/platform-web/releases?per_page=1"),
  ]);
  const at = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
  return { checks, at };
}
