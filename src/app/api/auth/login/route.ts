import * as client from "openid-client";
import { cookies } from "next/headers";
import { authEnv, cookieOptions, LOGIN_COOKIE, oidcConfig } from "@/lib/auth";
import { seal } from "@/lib/session";

export async function GET() {
  const env = authEnv();
  if (!env) return new Response("Sign-in is not configured", { status: 503 });

  const verifier = client.randomPKCECodeVerifier();
  const state = client.randomState();
  const url = client.buildAuthorizationUrl(await oidcConfig(env), {
    redirect_uri: `${env.appUrl}/api/auth/callback`,
    scope: "openid email profile offline_access", // offline_access: Authentik issues a refresh token only with it
    code_challenge: await client.calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
    state,
  });

  (await cookies()).set(LOGIN_COOKIE, await seal({ verifier, state }, env.sessionSecret, 600), cookieOptions(env.appUrl, 600));
  return Response.redirect(url, 302);
}
