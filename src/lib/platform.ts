// Server-side calls to the platform through api-gateway (cluster-internal); the access token never reaches the browser.
export type Me = { identityId: string; displayName: string | null; status: string; accessUntil: string | null; owner: boolean };
export type Person = Me;

async function call<T>(accessToken: string, path: string, method = "GET"): Promise<T | null> {
  const gateway = process.env.GATEWAY_URL;
  if (!gateway) return null;
  try {
    const response = await fetch(`${gateway}/api/identity${path}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error(`${method} /api/identity${path} failed`, response.status);
      return null;
    }
    return response.status === 204 ? ({} as T) : ((await response.json()) as T);
  } catch (e) {
    console.error(`${method} /api/identity${path} failed`, e instanceof Error ? e.message : e);
    return null;
  }
}

export const getMe = (accessToken: string) => call<Me>(accessToken, "/me");
export const getPeople = (accessToken: string) => call<Person[]>(accessToken, "/people");
export const extendPerson = (accessToken: string, id: string) => call<Person>(accessToken, `/people/${id}/extend`, "POST");
export const unblockPerson = (accessToken: string, id: string) => call<object>(accessToken, `/people/${id}/unblock`, "POST");
export const blockPerson = (accessToken: string, id: string) => call<object>(accessToken, `/people/${id}/block`, "POST");
export const deletePerson = (accessToken: string, id: string) => call<object>(accessToken, `/people/${id}`, "DELETE");

/** Days until the end of access, rounded up; null for the owner (no end). */
export function daysLeft(accessUntil: string | null, now = Date.now()): number | null {
  return accessUntil ? Math.ceil((Date.parse(accessUntil) - now) / 86_400_000) : null;
}
