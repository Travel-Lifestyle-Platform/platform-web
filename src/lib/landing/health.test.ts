import { afterEach, describe, expect, it, vi } from "vitest";
import { discoveryUrl, probe } from "./health";

afterEach(() => vi.unstubAllGlobals());

describe("health", () => {
  it("builds the OIDC discovery URL with or without a trailing slash", () => {
    const want = "http://auth.localhost/application/o/platform-web/.well-known/openid-configuration";
    expect(discoveryUrl("http://auth.localhost/application/o/platform-web/")).toBe(want);
    expect(discoveryUrl("http://auth.localhost/application/o/platform-web")).toBe(want);
  });

  it("is green only when the dependency answers 2xx", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("{}", { status: 200 })));
    expect(await probe("Sign-in", "http://x")).toMatchObject({ ok: true, detail: expect.stringMatching(/^\d+ ms$/) });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("", { status: 500 })));
    expect(await probe("Sign-in", "http://x")).toEqual({ name: "Sign-in", ok: false, detail: "HTTP 500" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new TypeError("fetch failed")));
    expect(await probe("Sign-in", "http://x")).toEqual({ name: "Sign-in", ok: false, detail: "no answer" });
  });
});
