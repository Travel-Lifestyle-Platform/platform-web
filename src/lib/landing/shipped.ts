import { cacheLife } from "next/cache";

export type Shipped = { kind: string; what: string; when: string };

// Public repositories whose GitHub Releases feed "What shipped".
const REPOS = ["Travel-Lifestyle-Platform/platform-web"];
const MAX_ITEMS = 5;

/** Reads the lines written by scripts/release-notes.mjs: "- <kind>: <text>". */
export function parseNotes(body: string): { kind: string; what: string }[] {
  return body
    .split("\n")
    .map((line) => line.match(/^- ([a-z]+): (.+)$/))
    .filter((m) => m !== null)
    .map(([, kind, what]) => ({ kind, what: what.trim() }));
}

type Release = { tag_name: string; body: string | null; published_at: string | null; draft: boolean };

/** Latest release-note lines; `null` when GitHub did not answer (as opposed to `[]`: no releases yet). */
export async function getShipped(): Promise<Shipped[] | null> {
  "use cache";
  cacheLife("hours");
  try {
    const lists = await Promise.all(
      REPOS.map(async (repo) => {
        const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, {
          headers: { Accept: "application/vnd.github+json" },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) throw new Error(`GitHub ${res.status}`);
        return (await res.json()) as Release[];
      }),
    );
    return lists
      .flat()
      .filter((r) => !r.draft && r.published_at)
      .sort((a, b) => b.published_at!.localeCompare(a.published_at!))
      .flatMap((r) => {
        const when = new Date(r.published_at!).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
        return parseNotes(r.body ?? "").map((n) => ({ ...n, when: `${when} · ${r.tag_name}` }));
      })
      .slice(0, MAX_ITEMS);
  } catch {
    // GitHub unreachable or rate-limited: the page says so instead of breaking
    return null;
  }
}
