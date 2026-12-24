import * as client from "openid-client";
import { cookies } from "next/headers";
import { authEnv, getSession, oidcConfig, SESSION_COOKIE } from "@/lib/auth";

// shortcut: GET logout (a forced-logout link is possible); a POST form would be blocked by CSP form-action on the redirect to Authentik. Revisit with nonce-based CSP.
export async function GET(request: Request) {
  const env = authEnv();
  if (!env) return new Response("Sign-in is not configured", { status: 503 });

  // Blocked or deleted (TC-L11): Authentik has already ended their sessions, so straight home with an explanation.
  const blocked = new URL(request.url).searchParams.has("blocked");
  const session = await getSession();
  (await cookies()).delete(SESSION_COOKIE);
  if (!session) return Response.redirect(`${env.appUrl}/${blocked ? "?blocked=1" : ""}`, 302);

  const config = await oidcConfig(env);
  if (session.refreshToken) {
    // A copied cookie must not keep minting access tokens after sign-out.
    await client.tokenRevocation(config, session.refreshToken).catch((e) => console.error("Refresh token revocation failed", e instanceof Error ? e.message : e));
  }

  if (blocked) return Response.redirect(`${env.appUrl}/?blocked=1`, 302);

  // No id_token_hint: Authentik logs request URLs, and the token carries name + email (GDPR data minimisation).
  // Without the hint Authentik rejects post_logout_redirect_uri, so its logout flow redirects back (platform-infrastructure blueprint).
  const url = client.buildEndSessionUrl(config, { client_id: env.clientId });
  return Response.redirect(url, 302);
}
