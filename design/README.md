# Design tokens — one look everywhere

`tokens.json` is the single source of truth for the Lifestyle Platform look: font families, corner radius, every colour for the dark (default) and light theme, and the brand images in `brand/`. Nothing else may hard-code these values.

## Use it

| Where | How |
|---|---|
| `platform-web` | `npm run tokens` → `src/app/tokens.generated.css` + `public/brand/`. Tailwind names: `bg-background`, `text-muted-foreground`, `bg-food`, `text-finance`, `text-brand`… |
| Another web UI | Read `tokens.json`, generate its CSS the same way (copy `scripts/build-tokens.mjs`). |
| Services that render something (push text, e-mail, PDF) | Read `tokens.json` at build time; use `themes.<name>.color.*`, `font.*`, `brand.*`. |
| Images | `https://<site>/brand/logo.svg`, `/brand/icon-192.png`, `/brand/icon-512.png` |

Fonts are Google Fonts (free, no key): load exactly the families in `font`.

## Change it

1. Edit `tokens.json` (both themes must keep the same colour names).
2. `npm run tokens`, then `npm test` — the tests fail if the generated CSS, the fonts in `src/app/layout.tsx` or the published images drift from this file.

<!-- shortcut: lives in platform-web while it is the only UI; move to its own package when a second UI appears -->
