---
name: Water recipe share and image import
description: Rules for share-link payloads and what is tried first in an imported picture.
---

Use a versioned compact share payload for recipe links, carrying salt rows, source-water entries, volumes, and final readings. Any payload with source waters opens Watermancer; salt-only payloads open Alchemist. Image imports use the data inside the PNG when it is there (instant); otherwise the picture goes to the background reader, which tries its QR codes (recovery or share link) before the words it read. See [Any recipe can be imported](any-recipe-import.md).

**Why:** PNG metadata is lost when image services re-encode cards, while the QR survives. Scanning for a QR first froze the page for a second or more on every picture, so it now happens in the worker. Source-water state must travel with the link so an import can restore the finished-water workflow rather than only its salts.

**How to apply:** Keep the raw `WMQR1:` recovery QR separate from the HTTPS share-link QR, but let new recovery QR payloads wrap the complete share token so either QR restores waters. Continue accepting older salt-only recovery payloads, and preserve browser-history cleanup after a successful or invalid share-link attempt.

For direct Mixer uploads, decode a valid share token at the shared image/import boundary. A Mixer card (`coffee-water-mix` version 2) restores every row of the blend; a recipe card from any other page is added as one recipe row, using its finished readings (or, if it has none, the readings worked out from its waters and salts).

**Why:** Since 2026-12-05 the Mixer only mixes ready-made solutions (see [Mixer mixes ready-made solutions](mixer-ready-made-solutions.md)). A Calculator or Watermancer card is a jug the user has already made, so it is poured as a whole; its salts are never brought into the Mixer. Decoding only in the surrounding app flow would still duplicate token handling.

**How to apply:** Keep legacy JSON and PNG-metadata imports on their existing source-snapshot path. Old two-water Mixer files (version 1) still import as one recipe from their finished readings.
