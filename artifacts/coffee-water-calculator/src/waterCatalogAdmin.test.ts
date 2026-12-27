import { describe, expect, it } from 'vitest';
import { buildEditorList, hiddenBuiltInNames, HIDDEN_MARKER } from '../../api-server/src/lib/waterCatalogAdmin';

const builtIn = [
  { id: 1, name: 'Gerolsteiner', ions: { calcium: 348 }, metadata: { tds: 2500 }, shared: 'yes', createdAt: '2026-08-25T00:00:00.000Z' },
  { id: 2, name: 'Volvic', ions: { calcium: 12 }, shared: 'yes', createdAt: '2026-08-25T00:00:00.000Z' },
  { id: 3, name: 'Private sample', ions: { calcium: 1 }, shared: 'no', createdAt: '2026-08-25T00:00:00.000Z' },
];

describe('water editor list', () => {
  it('lists database waters first, then built-in ones, with hidden built-ins marked', () => {
    const rows = [
      { id: 10, name: 'Gerolsteiner (edited)', ions: { calcium: '350', bad: 'x' }, shared: 'yes', createdAt: '2026-12-27T00:00:00.000Z' },
      { id: 11, name: 'gerolsteiner', ions: {}, shared: HIDDEN_MARKER, createdAt: '2026-12-27T00:00:00.000Z' },
      { id: 12, name: 'Old scan', ions: { sodium: 3 }, shared: 'no', createdAt: '2026-01-01T00:00:00.000Z' },
    ];
    const list = buildEditorList(rows, builtIn);
    expect(list.map(water => [water.key, water.status, water.id])).toEqual([
      ['db-10', 'live', 10],
      ['db-12', 'not-shared', 12],
      ['built-in-1', 'hidden', 11],
      ['built-in-2', 'live', null],
    ]);
    expect(list[0].ions).toEqual({ calcium: 350 });
    expect(list[2].metadata).toEqual({ tds: 2500 });
  });

  it('matches marker names the way the catalog compares names', () => {
    const markers = hiddenBuiltInNames([{ id: 5, name: '  Volvic ', ions: {}, shared: HIDDEN_MARKER, createdAt: new Date() }]);
    expect(markers.get('volvic')).toBe(5);
  });
});
