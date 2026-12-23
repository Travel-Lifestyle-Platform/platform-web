// Server-side calls to the platform through api-gateway (cluster-internal); the access token never reaches the browser.
export type Me = { identityId: string; displayName: string | null; status: string };

export async function getMe(accessToken: string): Promise<Me | null> {
  const gateway = process.env.GATEWAY_URL;
  if (!gateway) return null;
  try {
    const response = await fetch(`${gateway}/api/identity/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      console.error("GET /api/identity/me failed", response.status);
      return null;
    }
    return (await response.json()) as Me;
  } catch (e) {
    console.error("GET /api/identity/me failed", e instanceof Error ? e.message : e);
    return null;
  }
}
