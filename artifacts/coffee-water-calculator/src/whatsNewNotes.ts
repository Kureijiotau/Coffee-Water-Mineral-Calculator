// "What's new": a few short lines per update for everyone who uses the app, newest first. Only what people
// can see and use: never the hidden pages (/lab, /inbox, /waters) or fixes behind the scenes. Add a release
// when a ship brings something people will notice. Its id is the ship date (YYYY-MM-DD), so ids sort by date; a
// second ship on the same day adds -2 (YYYY-MM-DD-2), which sorts after that day's first.

export type WhatsNewRelease = { id: string; items: string[] };

export const WHATS_NEW: WhatsNewRelease[] = [
  {
    id: '2027-01-02-2',
    items: [
      'The taste cup now shows each mineral as its own shape',
    ],
  },
  {
    id: '2027-01-02',
    items: [
      'Daily driver, the Watermancer signature recipe, is now on the phone',
      'On the phone, mineral water is part of the recipe: the salts go in as written, and a bigger batch takes more water',
      'Turn on “Water covers the recipe” to cut the salts back by what the water brings',
      'The phone layout now updates by itself when a new version is out',
    ],
  },
  {
    id: '2027-01-01',
    items: [
      'A new phone layout, made for one thumb',
      'Lotus drops: make any recipe with the four Lotus bottles, drop by drop',
      'On the phone, salts go up 1 mg (or 1 ppm) a tap and mineral water 1 mL; hold + or − to speed up',
      'A cleaner look for recipe cards and saved card pictures',
      'Tours for the Lotus tab and the phone screens: tap ? to see them again',
    ],
  },
];

/** The newest release id this device has seen. */
export const WHATS_NEW_SEEN_KEY = 'watermancer.whats-new.v1';

/** Releases newer than `seenId` (every one when nothing was seen yet), newest first. */
export function releasesAfter(seenId: string | null, releases: readonly WhatsNewRelease[] = WHATS_NEW): WhatsNewRelease[] {
  return releases.filter(release => seenId === null || release.id > seenId);
}

/** True when this browser has used Watermancer before: some of its saved settings are already there. */
export function visitedBefore(keys: readonly string[]): boolean {
  return keys.some(key => key !== WHATS_NEW_SEEN_KEY && /^(watermancer|coffee-water|cwm\.)/i.test(key));
}

/** What one visit should do: show these releases, or quietly mark everything seen (a first visit). */
export function whatsNewOnOpen(seenId: string | null, keys: readonly string[], releases: readonly WhatsNewRelease[] = WHATS_NEW) {
  const newest = releases[0]?.id ?? null;
  if (!newest) return { show: [] as WhatsNewRelease[], markSeen: null };
  if (seenId === null && !visitedBefore(keys)) return { show: [] as WhatsNewRelease[], markSeen: newest };
  return { show: releasesAfter(seenId, releases), markSeen: null };
}
