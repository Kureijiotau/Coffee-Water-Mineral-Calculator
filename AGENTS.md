# Watermancer

Coffee-water chemistry app: mineral recipes, Watermancer ion matching, concentrates (DIY, Lotus drops, Peak Kitchen), Mixer and the R. Asami Week 1 guide. Live at https://www.watermancer.quest. GitHub: `Kureijiotau/Coffee-Water-Mineral-Calculator`.

## Owner's rules

- Common sense and chemical accuracy come first. Check numbers against published sources and first principles; when a number is wrong, say so plainly.
- Keep on-screen words to a minimum. Explanations go behind the small `?` help tips (`HelpTip`).
- Salts and ions are color-coded through `src/ChemColor.tsx` (a salt takes its first ion's color). Use it for any new salt or ion text.
- Salt targets are **mg/L of the anhydrous salt**. Hydrated forms only change the weight to weigh. Published recipes in grams of crystals (Epsom, MgCl₂ flakes, CaCl₂·2H₂O, gypsum) must be converted, never typed in as targets.
- Concentrates are mass-based: weigh salt, then add water to the total weight. DIY recipe bottles carry (N+1)/N of their salt so readings describe the finished cup (brewing water plus dose).
- Durable product and chemistry decisions live in `docs/decisions/` (index in its `README.md`). Read the relevant note before changing that area; add a note when the owner agrees a new rule.

## Branches and shipping

- Work on `dev`. Pushing `dev` builds a Vercel preview (guest-only, no sign-in) and runs the GitHub checks.
- `main` deploys straight to the live site. Only merge `dev` into `main` and push when the owner says "ship", and only after the checks on `dev` are green.
- Never force-push or rewrite history.

## Two assistants, one at a time

Claude Code is the main assistant on this repo; Codex (in the ChatGPT app) is the backup for when Claude's usage runs out. They take turns and never work at the same time. Both read this file.

- **Starting a session:** `git checkout dev`, `git pull origin dev`, then read `HANDOFF.md` (where things stand and what is open) and the relevant `docs/decisions/` notes.
- **Before stopping or switching:** finish or shelve the change (nothing half-done in the working tree), run the checks for what you touched, commit to `dev` and push it, then update `HANDOFF.md`: what you did, what is waiting, what is unshipped. Commit and push that too.
- Write commit messages in plain words, saying what changed and why. Never force-push or rewrite history.

## Owner's standing requests

- Show each fix locally first: run the dev server (http://localhost:3000) so the owner can see it on this PC, and commit and push `dev` only after they have looked.
- Features are built in and free to run: no paid APIs, nothing that slows the app.
- The owner enters passwords, API keys and connection strings themselves. Never put secrets in the repo, and don't bypass TLS verification.
- Ask before downloading anything; say the file, where it comes from and its size.
- Prototypes and mock-ups go on throwaway branches (`prototype/...`), never on `dev`.
- The Cupping Card app (in `Documents\Cupping Card`) is a separate project: keep it out of this repo and its GitHub.

## Layout

- `artifacts/coffee-water-calculator` — the web app (React, Vite, Tailwind). Tests: Vitest (`src/*.test.ts`) and Playwright (`e2e/`).
- `artifacts/api-server` — Express API (accounts sync, community waters, label scanning). Bundled into the web project's Vercel functions via `api/`, and also deployed as its own Vercel project.
- `lib/` — shared database schema (Drizzle), API spec and clients.
- `assets/` — images imported by the app through `@assets/...`.
- `research/` — source research. `archive/` — retired scripts and scratch files.
- Windows desktop build: `pnpm --filter @workspace/coffee-water-calculator run desktop:build` (Electron); the GitHub workflow builds an installer on `watermancer-v*` tags.

## Commands (Windows, from the repo root unless noted)

- Install: `pnpm install`
- Dev server: `pnpm --filter @workspace/coffee-water-calculator run dev` (http://localhost:3000)
- Type check: `pnpm run typecheck`
- In `artifacts/coffee-water-calculator`:
  - unit tests: `pnpm test`
  - unused-code check: `pnpm run check:unused-live`
  - browser tests: `pnpm exec playwright test` (starts its own server on port 4173; set `PLAYWRIGHT_PORT=3000` to reuse a running dev server)

## Data and secrets

- Production API data is in Neon (Vercel integration). Preview deployments and local API work use the Neon **dev** branch, never the production database.
- Production-only secrets on Vercel: Clerk keys, `GEMINI_API_KEY`, `VITE_API_URL`, `VITE_CLERK_*`. Previews and local API work therefore run guest-only and without label scanning: without `CLERK_SECRET_KEY` the API skips Clerk and account sync answers 401.
- Local API work: run `pnpm --filter @workspace/api-server run dev` (port 8080) with `DATABASE_URL` for the Neon dev branch set in the shell, and point the app at it with `VITE_API_URL=http://localhost:8080`. Never put secrets in the repo.
- Sign-in uses a Clerk app created through Replit's managed auth; its settings were managed in Replit's Auth pane.
- Clerk's Frontend API CNAME is on the apex domain: strip `www.` before deriving host-based keys (see `docs/decisions/clerk-www-cname-key-host.md`).
- Vite only inlines `VITE_*` variables written with dot notation (`import.meta.env.VITE_X`).
