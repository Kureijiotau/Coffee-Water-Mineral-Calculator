---
name: What's new
description: Every ship that brings something users will notice adds a few short "What's new" lines, shown once after the update to returning visitors.
---

`src/whatsNewNotes.ts` holds the notes, newest first: one release per ship, its id the ship date (YYYY-MM-DD; a second ship on the same day adds -2, so it still sorts after that day's first and reaches people who saw it), with one to five short lines. `src/WhatsNew.tsx` shows the unseen releases in a small card once the opening animation has landed and no guided tour is open, on the full site and the phone view. "Got it" or Esc marks them read on the device (`watermancer.whats-new.v1` holds the newest id seen). A first visit never sees the card, because everything is new to them; it only marks the notes read. It tells a first visit from a return by whether any of the app's saved settings (`watermancer…`, `coffee-water…`, `cwm.…`) existed as the page loaded. The phone's More menu has "What's new" to open it again.

**Why:** The owner wants the wider user base to see, in a few words, what an update added (2027-01-01), without the small details or the work behind the scenes.

**How to apply:** When shipping, add a release if users will notice the change. Write what people can now see or do, in plain words, one line each ("Phone salts go up 1 mg or 1 ppm a tap"). Leave out the hidden pages (/lab, /inbox, /waters), test-only or internal fixes, and anything the owner hasn't made public. No release for a ship with nothing visible. The Playwright setup marks every note read (`9999-12-31`); `e2e/whats-new.spec.ts` covers the card.
