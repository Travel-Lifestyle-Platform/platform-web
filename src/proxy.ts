import * as client from "openid-client";
import { NextResponse, type NextRequest } from "next/server";
import { authEnv, cookieOptions, oidcConfig, SESSION_COOKIE, SESSION_MAX_AGE, type Session } from "@/lib/auth";
import { refreshIfNeeded } from "@/lib/refresh";
import { seal, unseal } from "@/lib/session";

// Server components cannot set cookies, so an expiring access token is refreshed here, before the page renders.
// shortcut: two pages refreshing at the same moment both use the same refresh token; if Authentik starts rotating
// and revoking on reuse, the loser is signed out — add a per-session lock when that happens.
export async function proxy(request: NextRequest) {
  const env = authEnv();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!env || !token) return NextResponse.next();

  const current = await unseal<Session>(token, env.sessionSecret);
  const { session, changed } = await refreshIfNeeded(current, Math.floor(Date.now() / 1000), async (refreshToken) =>
    client.refreshTokenGrant(await oidcConfig(env), refreshToken),
  );
  if (!changed) return NextResponse.next();

  // Update the request too, so this very render already sees the new tokens (or no session).
  if (session) {
    const sealed = await seal(session, env.sessionSecret, SESSION_MAX_AGE);
    request.cookies.set(SESSION_COOKIE, sealed);
    const response = NextResponse.next({ request });
    response.cookies.set(SESSION_COOKIE, sealed, cookieOptions(env.appUrl, SESSION_MAX_AGE));
    return response;
  }
  request.cookies.delete(SESSION_COOKIE);
  const response = NextResponse.next({ request });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  // Pages only: sign-in routes manage the cookie themselves, static files need no session.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|webp|jpg)$).*)"],
};
