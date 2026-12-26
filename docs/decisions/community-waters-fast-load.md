---
name: Community waters load fast
description: The public water catalog is cached at the CDN edge and on the device, so the community browser opens at once.
---

The community water browser must open at once (owner's request, 2026-12-25: "make it that community waters load way faster, like way snappier"). Before this, every open queried the database on a US server: about 0.5 s, and 2.5 s from a cold start, for a 3 KB list.

- `GET /api/waters` sends `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=86400`, so the CDN answers from the edge and refreshes behind it (15 s for the bundled fallback).
- The app keeps the last catalog on the device (`communityWatersCache.ts`) and shows it at once, refreshing quietly behind it. "Loading…" shows only when nothing is saved yet.
- When the saved copy is missing or over 12 hours old, the app fetches it quietly 4 s after start.
- Right after a share, the refresh adds `?fresh=` to skip the CDN copy, so the new water shows (see community-water-share-feedback).

**How to apply:** Keep the edge cache header and the device copy when changing the catalog route or the browser; never block the browser on the network when a saved copy exists.
