import { describe, expect, it } from 'vitest';
import { WHATS_NEW, WHATS_NEW_SEEN_KEY, releasesAfter, visitedBefore, whatsNewOnOpen } from './whatsNewNotes';

const releases = [
  { id: '2027-02-01', items: ['b'] },
  { id: '2027-01-01', items: ['a'] },
];

describe("What's new", () => {
  it('lists releases newest first, with ids that are ship dates', () => {
    const ids = WHATS_NEW.map(release => release.id);
    expect(ids.every(id => /^\d{4}-\d{2}-\d{2}(-\d)?$/.test(id))).toBe(true);
    expect([...ids].sort().reverse()).toEqual(ids);
    expect(WHATS_NEW.every(release => release.items.length > 0 && release.items.length <= 5)).toBe(true);
  });

  it("shows a day's second ship to someone who saw its first", () => {
    const sameDay = [{ id: '2027-01-02-2', items: ['c'] }, { id: '2027-01-02', items: ['b'] }, { id: '2027-01-01', items: ['a'] }];
    expect(releasesAfter('2027-01-02', sameDay).map(release => release.id)).toEqual(['2027-01-02-2']);
    expect(releasesAfter('2027-01-02-2', sameDay)).toEqual([]);
    expect(releasesAfter('2027-01-02-2', [{ id: '2027-01-03', items: ['d'] }, ...sameDay]).map(release => release.id)).toEqual(['2027-01-03']);
  });

  it('keeps the notes for users: nothing about the hidden pages', () => {
    const text = WHATS_NEW.flatMap(release => release.items).join(' ').toLowerCase();
    for (const hidden of ['lab', 'inbox', '/waters', 'kh / gh dial']) expect(text).not.toContain(hidden);
  });

  it('shows only the releases newer than the last one seen', () => {
    expect(releasesAfter(null, releases).map(release => release.id)).toEqual(['2027-02-01', '2027-01-01']);
    expect(releasesAfter('2027-01-01', releases).map(release => release.id)).toEqual(['2027-02-01']);
    expect(releasesAfter('2027-02-01', releases)).toEqual([]);
  });

  it('tells a return visit from a first one by the saved settings', () => {
    expect(visitedBefore([])).toBe(false);
    expect(visitedBefore([WHATS_NEW_SEEN_KEY, 'unrelated'])).toBe(false);
    expect(visitedBefore(['cwm.profiles'])).toBe(true);
    expect(visitedBefore(['coffee-water-dropper-calibration'])).toBe(true);
    expect(visitedBefore(['watermancer.brewer-tour.v1'])).toBe(true);
  });

  it('shows new notes on a return visit and quietly marks them seen on a first visit', () => {
    expect(whatsNewOnOpen(null, [], releases)).toEqual({ show: [], markSeen: '2027-02-01' });
    expect(whatsNewOnOpen(null, ['cwm.profiles'], releases).show.map(release => release.id)).toEqual(['2027-02-01', '2027-01-01']);
    expect(whatsNewOnOpen('2027-01-01', ['cwm.profiles'], releases).show.map(release => release.id)).toEqual(['2027-02-01']);
    expect(whatsNewOnOpen('2027-02-01', ['cwm.profiles'], releases)).toEqual({ show: [], markSeen: null });
  });
});
