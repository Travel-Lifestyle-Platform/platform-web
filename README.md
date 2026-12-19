# platform-web

## 1. Purpose and responsibility

The Travel Lifestyle Platform's web front end: the public portfolio Hub and, after sign-in, each user's Hub with tiles for Food, Shopping, Finance and Travel. Installable as a PWA. Owns presentation only — business logic lives in the backend services behind `api-gateway`.

## 2. Repository classification

**Application/frontend** (`REP-CLS-01`).

## 3. Technology/runtime prerequisites

Node.js 22, npm. Next.js 16 (App Router), Tailwind CSS 4, shadcn/ui — per the project's ADR-020. Docker for the container image.

## 4. Local setup

```
npm ci
```

## 5. How to run the primary workload

```
npm run dev        # http://localhost:3000
```

## 6. Canonical commands

| Command | Status |
|---|---|
| `setup` | `npm ci` |
| `run` | `npm run dev` |
| `lint` | `npm run lint` |
| `test` | `npm test` (Vitest) |
| `build` | `npm run build` (standalone output) |
| `package` | `docker build -t platform-web .` |
| `validate` | `npm run lint && npm run typecheck && npm test` |

## 7. Configuration contract

See [`.env.example`](.env.example). No secrets in the repository or the image; production values come from SOPS-encrypted secrets in `platform-infrastructure`.

## 8. Main system boundaries and owned interfaces

Owns: pages, the web app manifest, `GET /api/health` (liveness). Does not own: authentication (Authentik, ADR-016), domain data (backend services, R2+), routing at the edge (NGINX, ADR-015).

## 9. Relevant architecture / ADR documentation

[ADR-002](https://github.com/Travel-Lifestyle-Platform/engineering-ecosystem/blob/main/docs/adr/ADR-002-language-framework-baseline.md) (TypeScript/Next.js), [ADR-015](https://github.com/Travel-Lifestyle-Platform/engineering-ecosystem/blob/main/docs/adr/ADR-015-edge-cloudflare-tunnel-nginx.md) (edge), [ADR-016](https://github.com/Travel-Lifestyle-Platform/engineering-ecosystem/blob/main/docs/adr/ADR-016-authentik-authentication.md) (login); project ADR-018 (delivery) and ADR-020 (PWA, zero cost). Repository-local ADRs: [`docs/adr/`](docs/adr/).

## 10. Deployment or publication entry point

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) builds, scans (Trivy) and pushes `ghcr.io/travel-lifestyle-platform/platform-web:<sha>` on `main`. Clusters pull it via `platform-infrastructure` overlays — Argo CD (dev), Flux (prod).

## 11. Operational/runbook entry point

`platform-infrastructure/docs/runbooks/`. Liveness: `GET /api/health` → `{"status":"ok"}`.

## 12. Known repository-specific standards and deviations

Content-Security-Policy allows `'unsafe-inline'` scripts until nonce-based CSP is introduced (marked `shortcut:` in `next.config.ts`). This repository is public: no internal hostnames, IPs or secrets.
