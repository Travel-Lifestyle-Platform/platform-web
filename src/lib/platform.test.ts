import { describe, expect, it } from "vitest";
import { daysLeft, explain, ingredientsText, parseIngredients } from "./platform";

describe("daysLeft", () => {
  const now = Date.parse("2027-01-01T09:00:00Z");
  it("rounds up and is null without an end", () => {
    expect(daysLeft("2027-01-15T08:00:00Z", now)).toBe(14);
    expect(daysLeft("2027-01-01T10:00:00Z", now)).toBe(1);
    expect(daysLeft("2026-12-30T09:00:00Z", now)).toBe(-2);
    expect(daysLeft(null, now)).toBeNull();
  });
});

describe("explain", () => {
  it("says how often and how long ago", () => {
    expect(explain({ rhythmDays: 7, daysSince: 8 })).toBe("you buy it about every 7 days · last 8 days ago");
    expect(explain({ rhythmDays: 1, daysSince: 0 })).toBe("you buy it about every 1 day · bought today");
    expect(explain({ rhythmDays: null, daysSince: 1 })).toBe("last 1 day ago");
    expect(explain({ rhythmDays: null, daysSince: null })).toBe("");
  });
});

describe("parseIngredients", () => {
  it("reads one per line with the amount after the first comma, and back", () => {
    const parsed = parseIngredients("Eggs, 3\n\n  Flour , 200 g, sifted \nSalt\n");
    expect(parsed).toEqual([
      { name: "Eggs", amount: "3" },
      { name: "Flour", amount: "200 g, sifted" },
      { name: "Salt", amount: null },
    ]);
    expect(ingredientsText(parsed)).toBe("Eggs, 3\nFlour, 200 g, sifted\nSalt");
  });
});
