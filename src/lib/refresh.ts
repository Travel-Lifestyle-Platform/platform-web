import type { TokenEndpointResponse } from "openid-client";

// What the session cookie holds: tokens only, no profile (the name comes from Platform Identity).
export type Session = { accessToken: string; refreshToken?: string; expiresAt: number };

const EARLY_SECONDS = 60; // refresh a minute early so a token never expires mid-request

export function sessionFromTokens(tokens: TokenEndpointResponse, nowSeconds: number, previousRefreshToken?: string): Session {
  return {
    accessToken: tokens.access_token,
    // Authentik may rotate the refresh token; keep the old one when it does not send a new one.
    refreshToken: tokens.refresh_token ?? previousRefreshToken,
    expiresAt: nowSeconds + (tokens.expires_in ?? 0),
  };
}

/** `changed` false: keep the cookie as it is. `session` null with `changed`: sign out (no refresh token or refresh failed). */
export async function refreshIfNeeded(
  session: Session | null,
  nowSeconds: number,
  refresh: (refreshToken: string) => Promise<TokenEndpointResponse>,
): Promise<{ session: Session | null; changed: boolean }> {
  if (!session || session.expiresAt - EARLY_SECONDS > nowSeconds) return { session, changed: false };
  if (!session.refreshToken) return { session: null, changed: true };
  try {
    return { session: sessionFromTokens(await refresh(session.refreshToken), nowSeconds, session.refreshToken), changed: true };
  } catch (e) {
    console.error("Token refresh failed", e instanceof Error ? e.message : e);
    return { session: null, changed: true };
  }
}
