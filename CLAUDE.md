# CLAUDE.md

@AGENTS.md

Purpose: the Travel Lifestyle Platform web front end (portfolio Hub + signed-in Hub), installable as a PWA. Presentation only; business logic lives behind `api-gateway`.

Classification: Application/frontend (`REP-CLS-01`).

Canonical commands: `npm ci`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

Governed by: `000_ENGINEERING_PLAYBOOK.md`, `020_REPOSITORY_STANDARD.md`; platform decisions in `engineering-ecosystem/docs/adr/` and the project's ADR-018…021.

Constraints and hazards:

- Public repository — never commit secrets, internal hostnames, IPs, ports or versions of the home lab.
- Look (fonts, colours, radius, brand images) comes only from `design/tokens.json` → `npm run tokens`; never hard-code them.
- English only (ADR-020). Tailwind + shadcn/ui; add shadcn components with `npx shadcn@latest add`, don't hand-copy.
- Zero-cost policy: no paid APIs or paid AI (ADR-020).
- Tokens never in localStorage or client JS: the encrypted HttpOnly session cookie holds only access + refresh token (under 4 KB); `src/proxy.ts` refreshes them; platform calls go server-side through `api-gateway` (`src/lib/platform.ts`).
