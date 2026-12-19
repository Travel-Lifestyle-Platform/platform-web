import * as client from "openid-client";
import { cookies } from "next/headers";
import { authEnv, cookieOptions, LOGIN_COOKIE, oidcConfig, SESSION_COOKIE, SESSION_MAX_AGE, type Session } from "@/lib/auth";
import { seal, unseal } from "@/lib/session";

export async function GET(request: Request) {
  const env = authEnv();
  if (!env) return new Response("Sign-in is not configured", { status: 503 });

  const jar = await cookies();
  const login = await unseal<{ verifier: string; state: string }>(jar.get(LOGIN_COOKIE)?.value, env.sessionSecret);
  jar.delete(LOGIN_COOKIE);
  if (!login) return Response.redirect(`${env.appUrl}/?error=login_expired`, 302);

  // The pod sees its own host in request.url; Authentik validates the public redirect URI.
  const { pathname, search } = new URL(request.url);
  let tokens;
  try {
    tokens = await client.authorizationCodeGrant(await oidcConfig(env), new URL(pathname + search, env.appUrl), {
      pkceCodeVerifier: login.verifier,
      expectedState: login.state,
    });
  } catch (e) {
    console.error("OIDC callback failed", e instanceof Error ? e.message : e);
    return Response.redirect(`${env.appUrl}/?error=login_failed`, 302);
  }

  const claims = tokens.claims()!;
  const session: Session = {
    sub: claims.sub,
    name: typeof claims.name === "string" ? claims.name : undefined,
    email: typeof claims.email === "string" ? claims.email : undefined,
    idToken: tokens.id_token!,
  };
  jar.set(SESSION_COOKIE, await seal(session, env.sessionSecret, SESSION_MAX_AGE), cookieOptions(env.appUrl, SESSION_MAX_AGE));
  return Response.redirect(`${env.appUrl}/`, 302);
}
