import { describe, expect, it } from "vitest";
import { daysLeft } from "./platform";

describe("daysLeft", () => {
  const now = Date.parse("2027-01-01T09:00:00Z");
  it("rounds up and is null without an end", () => {
    expect(daysLeft("2027-01-15T08:00:00Z", now)).toBe(14);
    expect(daysLeft("2027-01-01T10:00:00Z", now)).toBe(1);
    expect(daysLeft("2026-12-30T09:00:00Z", now)).toBe(-2);
    expect(daysLeft(null, now)).toBeNull();
  });
});
