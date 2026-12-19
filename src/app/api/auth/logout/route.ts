import * as client from "openid-client";
import { cookies } from "next/headers";
import { authEnv, getSession, oidcConfig, SESSION_COOKIE } from "@/lib/auth";

// shortcut: GET logout (a forced-logout link is possible); a POST form would be blocked by CSP form-action on the redirect to Authentik. Revisit with nonce-based CSP.
export async function GET() {
  const env = authEnv();
  if (!env) return new Response("Sign-in is not configured", { status: 503 });

  const session = await getSession();
  (await cookies()).delete(SESSION_COOKIE);
  if (!session) return Response.redirect(`${env.appUrl}/`, 302);

  const url = client.buildEndSessionUrl(await oidcConfig(env), {
    id_token_hint: session.idToken,
    post_logout_redirect_uri: `${env.appUrl}/`,
  });
  return Response.redirect(url, 302);
}
