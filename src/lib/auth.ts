import * as client from "openid-client";
import { cookies } from "next/headers";
import { unseal } from "./session";

export const SESSION_COOKIE = "session";
export const LOGIN_COOKIE = "oidc_login"; // state + PKCE verifier while at Authentik
export const SESSION_MAX_AGE = 60 * 60 * 8;

export type Session = { sub: string; name?: string; email?: string; idToken: string };

export function authEnv() {
  const { OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, SESSION_SECRET, APP_URL } = process.env;
  if (!OIDC_ISSUER || !OIDC_CLIENT_ID || !OIDC_CLIENT_SECRET || !SESSION_SECRET || !APP_URL) return null;
  return { issuer: OIDC_ISSUER, clientId: OIDC_CLIENT_ID, clientSecret: OIDC_CLIENT_SECRET, sessionSecret: SESSION_SECRET, appUrl: APP_URL };
}

let config: Promise<client.Configuration> | undefined;

export function oidcConfig(env: NonNullable<ReturnType<typeof authEnv>>) {
  config ??= client
    .discovery(new URL(env.issuer), env.clientId, env.clientSecret, undefined, {
      // Dev Authentik runs on plain http (LAN, no domain yet); prod issuer is https.
      execute: env.issuer.startsWith("http://") ? [client.allowInsecureRequests] : [],
    })
    .catch((e) => {
      config = undefined; // retry discovery on the next request
      throw e;
    });
  return config;
}

export function cookieOptions(appUrl: string, maxAge: number) {
  return { httpOnly: true, sameSite: "lax" as const, secure: appUrl.startsWith("https://"), path: "/", maxAge };
}

export async function getSession(): Promise<Session | null> {
  // Read cookies before the env check so the page stays dynamic even when built without OIDC env.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const env = authEnv();
  if (!env) return null;
  return unseal<Session>(token, env.sessionSecret);
}
