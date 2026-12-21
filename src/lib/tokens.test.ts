import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildCss, CSS_PATH, TOKENS_PATH } from "../../scripts/build-tokens.mjs";

const root = resolve(__dirname, "../..");
const tokens = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));

describe("design tokens", () => {
  it("generated CSS is up to date — run `npm run tokens` after editing design/tokens.json", () => {
    expect(readFileSync(CSS_PATH, "utf8")).toBe(buildCss(tokens));
  });

  it("both themes define the same colours", () => {
    expect(Object.keys(tokens.themes.light.color).sort()).toEqual(Object.keys(tokens.themes.dark.color).sort());
  });

  it("layout loads exactly the font families named in the tokens", () => {
    const layout = readFileSync(resolve(root, "src/app/layout.tsx"), "utf8");
    for (const t of Object.values(tokens.font) as { $value: string }[]) {
      expect(layout).toContain(`${t.$value.replaceAll(" ", "_")}({`);
    }
  });

  it("every brand image exists and is published", () => {
    for (const t of Object.values(tokens.brand) as { $value: string }[]) {
      expect(existsSync(resolve(root, "design", t.$value))).toBe(true);
      expect(readFileSync(resolve(root, "public", t.$value))).toEqual(readFileSync(resolve(root, "design", t.$value)));
    }
  });
});
