---
name: Watermancer compact live dock
description: Keep compact final-ion readings visible across the Watermancer tab while inputs change.
---

The Compact readings view is pinned to the bottom of the viewport by default while the user works anywhere in Watermancer. It continuously reflects final ion amounts, targets, and ratios; affected values highlight briefly after changes. Users can unpin the compact card to return it to the normal document flow. The Classic readings view keeps its existing Follow and transient feedback behavior.

**Why:** The user clarified that the point of compact readings is to see the effect of any adjustment without scrolling back to the readings section.

**How to apply:** Keep the compact dock pinned while the Compact view is selected, with a visible unpin control. Compare both actual ion values and targets so every displayed change is highlighted; refresh the same dock from all Watermancer inputs. Do not change Classic’s separate Follow preference when toggling the compact dock.

## Wrapping ion chips with fill bars (2026-12-25)

The owner's own design for the compact readings: the strip wraps onto more rows instead of scrolling sideways, and each ion chip is also a thin fill bar showing how much of its target the mix covers (rose once it goes over; an ion with no target fills once present). On phones and short screens (under 640 px wide or 500 px tall) the target numbers give way to the bars, the GH/KH/TDS units drop, and the ratios fold behind a Ratios chip. The floating Recipe steps button reads the dock's measured height (`--compact-dock-space`) so it always sits just above it.

**Why:** Compact scrolled sideways and cut off on laptops and phones; Classic is a large card.
