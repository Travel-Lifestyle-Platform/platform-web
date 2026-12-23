// Builds design/tokens.json (single source of truth for the look) into:
//   src/app/tokens.generated.css — CSS variables; <html data-theme> picks the theme (set by src/lib/theme.ts)
//   public/brand/*               — copies of the brand images
// Run: npm run tokens
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const TOKENS_PATH = resolve(root, "design/tokens.json");
export const CSS_PATH = resolve(root, "src/app/tokens.generated.css");

const vars = (colors, indent) =>
  Object.entries(colors).map(([name, t]) => `${indent}--${name}: ${t.$value};`).join("\n");

export function buildCss(tokens) {
  const def = tokens.defaultTheme.$value;
  const other = def === "dark" ? "light" : "dark";
  const fonts = Object.entries(tokens.font).map(([k, t]) => `  --font-family-${k}: "${t.$value}";`).join("\n");
  return `/* GENERATED from design/tokens.json — do not edit. Run: npm run tokens */
:root {
  color-scheme: ${def};
  --radius: ${tokens.radius.$value};
${fonts}
${vars(tokens.themes[def].color, "  ")}
}

/* Without JS (no data-theme) the default theme stays. */
:root[data-theme="${other}"] {
  color-scheme: ${other};
${vars(tokens.themes[other].color, "  ")}
}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tokens = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
  writeFileSync(CSS_PATH, buildCss(tokens));
  mkdirSync(resolve(root, "public/brand"), { recursive: true });
  for (const t of Object.values(tokens.brand)) {
    copyFileSync(resolve(root, "design", t.$value), resolve(root, "public", t.$value));
  }
  console.log("tokens → src/app/tokens.generated.css, public/brand/");
}
