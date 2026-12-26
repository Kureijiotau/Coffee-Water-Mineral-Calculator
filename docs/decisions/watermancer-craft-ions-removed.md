---
name: Watermancer Craft ions removed
description: The Craft ions pair-balancing dialog was removed from the Watermancer tab; don't bring it back unasked.
---

The "Craft ions" button and dialog (adjust one ion and let a chosen counter-ion move to keep the target set charge balanced) are gone from the Watermancer tab (owner's request, 2026-12-25: "I don't think anybody's using it. Not even I'm using it.").

**Why:** Nobody used it, and it added a button and a dialog to an already busy card.

**How to apply:** Don't restore the Craft ions control unless the owner asks. The charge-balance math in `watermancerChargeBalance.ts` stays, since the guide tests use its tolerance. This is separate from Auto-craft (salt matching) and from "Craft with mineral water as a base", which both stay.
