import { describe, expect, it } from "vitest";
import { resolveTheme, THEME_SCRIPT } from "./theme";

describe("theme", () => {
  it("a stored choice wins over the device", () => {
    expect(resolveTheme("light", false)).toBe("light");
    expect(resolveTheme("dark", true)).toBe("dark");
  });

  it("without a valid choice it follows the device", () => {
    expect(resolveTheme(null, true)).toBe("light");
    expect(resolveTheme("purple", false)).toBe("dark");
  });

  it("the inline script is valid JavaScript", () => {
    expect(() => new Function(THEME_SCRIPT)).not.toThrow();
  });
});
