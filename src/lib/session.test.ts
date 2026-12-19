import { describe, expect, it } from "vitest";
import { seal, unseal } from "./session";

const SECRET = "a".repeat(64);
const OTHER = "b".repeat(64);

describe("session cookie", () => {
  it("round-trips a payload", async () => {
    const token = await seal({ sub: "u1", name: "Alex" }, SECRET, 60);
    expect(await unseal(token, SECRET)).toMatchObject({ sub: "u1", name: "Alex" });
  });

  it("rejects a tampered, foreign-key, expired or missing token", async () => {
    const token = await seal({ sub: "u1" }, SECRET, 60);
    const tampered = token.slice(0, -4) + (token.endsWith("AAAA") ? "BBBB" : "AAAA");
    expect(await unseal(tampered, SECRET)).toBeNull();
    expect(await unseal(token, OTHER)).toBeNull();
    expect(await unseal(await seal({ sub: "u1" }, SECRET, -10), SECRET)).toBeNull();
    expect(await unseal(undefined, SECRET)).toBeNull();
  });

  it("refuses a short secret", async () => {
    await expect(seal({ sub: "u1" }, "abcd", 60)).rejects.toThrow(/64 hex/);
  });
});
