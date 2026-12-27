---
name: Water editor
description: The owner's hidden /waters page edits the community mineral water catalog, using the inbox key.
---

`/waters` is the owner's private editor for the mineral water catalog (owner, 2026-12-27). Nothing links to it. It asks for the same key as `/inbox` (the server's `TASTE_FEEDBACK_ADMIN_KEY`) and keeps it in the browser like the inbox does. The routes behind it are `/api/waters-admin` (list, add), `/api/waters-admin/hide`, and `PUT`/`DELETE /api/waters-admin/:id`, all checked by `requireAdminKey` in `artifacts/api-server/src/lib/adminKey.ts`.

The public catalog is the database's shared rows plus the built-in list in `artifacts/api-server/src/data/sharedWaters.ts`. Database waters are edited, taken out of the catalog or deleted in place. Built-in waters can't change in place: **Hide** adds a marker row (`shared = 'hidden'`, same name) that keeps the built-in water out of `GET /api/waters`, **Restore** deletes that marker, and **Edit** saves the edited copy as a normal shared row and hides the original. No migration was needed; the marker uses the existing `shared` text column.

Delete needs a second tap. The public catalog is cached for about a minute, so changes reach the app within a minute.

**How to apply:** Keep every owner-only route behind `requireAdminKey`. Keep marker rows out of anything public. To change a built-in water for good, edit `sharedWaters.ts` and remove its marker.
