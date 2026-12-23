import { describe, expect, it, vi } from "vitest";
import type { TokenEndpointResponse } from "openid-client";
import { refreshIfNeeded, sessionFromTokens, type Session } from "./refresh";
import { seal } from "./session";

const NOW = 1_000_000;
const tokens = (extra: Partial<TokenEndpointResponse> = {}) =>
  ({ access_token: "new-at", token_type: "bearer", expires_in: 3600, ...extra }) as TokenEndpointResponse;

describe("token refresh", () => {
  it("leaves a fresh token alone", async () => {
    const session: Session = { accessToken: "at", refreshToken: "rt", expiresAt: NOW + 600 };
    const refresh = vi.fn();
    expect(await refreshIfNeeded(session, NOW, refresh)).toEqual({ session, changed: false });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes a token that expires within a minute and keeps the old refresh token if none comes back", async () => {
    const refresh = vi.fn().mockResolvedValue(tokens());
    const result = await refreshIfNeeded({ accessToken: "at", refreshToken: "rt", expiresAt: NOW + 30 }, NOW, refresh);
    expect(refresh).toHaveBeenCalledWith("rt");
    expect(result).toEqual({ session: { accessToken: "new-at", refreshToken: "rt", expiresAt: NOW + 3600 }, changed: true });
  });

  it("takes a rotated refresh token", async () => {
    const result = await refreshIfNeeded({ accessToken: "at", refreshToken: "rt", expiresAt: NOW - 1 }, NOW, async () => tokens({ refresh_token: "rt2" }));
    expect(result.session?.refreshToken).toBe("rt2");
  });

  it("signs out when the refresh fails or there is no refresh token", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = async () => { throw new Error("invalid_grant"); };
    expect(await refreshIfNeeded({ accessToken: "at", refreshToken: "rt", expiresAt: NOW - 1 }, NOW, failing)).toEqual({ session: null, changed: true });
    expect(await refreshIfNeeded({ accessToken: "at", expiresAt: NOW - 1 }, NOW, failing)).toEqual({ session: null, changed: true });
  });

  it("no session, nothing to do", async () => {
    expect(await refreshIfNeeded(null, NOW, vi.fn())).toEqual({ session: null, changed: false });
  });

  it("the sealed cookie stays under 4 KB with Authentik-sized tokens", async () => {
    // Authentik dev: access token 1782 chars; leave room for longer claims and a long refresh token.
    const session = sessionFromTokens(tokens({ access_token: "x".repeat(2200), refresh_token: "y".repeat(200) }), NOW);
    expect((await seal(session, "a".repeat(64), 60)).length).toBeLessThan(4000);
  });
});
