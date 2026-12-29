---
name: Lab page
description: The owner's standalone tools live at the hidden /lab page, one tab each, served only with the lab password.
---

The owner's standalone tools (Sey sweetness dial, Calcite out card, Four taste dials) live at the hidden `/lab` page (owner, 2026-12-29). Nothing in the app links to it. Each tool has its own tab, styled like the Calculator's Brewer, Alchemist and Watermancer tabs: Sey's own wordmark for the Sey dial (copied from seycoffee.com with the owner's OK; it is Sey's trademark, fine on this private page but not for the public app), an RO filter housing for the Calcite card, and four dial segments in the app's acidity, sweetness, body and clarity colors for the taste dials. A tool with pages of its own would get sub-tabs under its tab, the way the Calculator holds its three modes.

The page asks once for the lab password and keeps it on that device until Lock. `GET /api/lab/:tool` returns a tool's page only when the request carries the password in the API's `LAB_PASSWORD` setting on Vercel; with none set, nobody gets in. Never put the password in the repo. The tools' files live in the API package (`artifacts/api-server/src/data/lab/`), not in the public app, and run unchanged in a frame on the page.

**Why:** The owner wants to try these tools privately and fold the ones that work well into the main site later.

**How to apply:** Add a tool by putting its page in that folder and listing it in both `artifacts/api-server/src/routes/lab.ts` and `src/LabPage.tsx`. Vercel reaches the nested `/api/lab/:tool` path only through its own entry file, `api/lab/[tool].mjs` (see `vercel-monorepo-api-deploy.md`); without it production answers NOT_FOUND although local runs work. When a tool moves into the main app, rebuild it there as a proper feature rather than framing its page.
