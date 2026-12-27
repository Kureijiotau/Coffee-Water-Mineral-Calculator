import { expect, test, type Route } from '@playwright/test';

type Water = { key: string; source: 'database' | 'built-in'; id: number | null; name: string; ions: Record<string, number>; status: string; createdAt: string; metadata?: Record<string, number> };

test('the hidden water editor edits, adds, hides, restores and deletes waters', async ({ page }) => {
  let waters: Water[] = [
    { key: 'db-7', source: 'database', id: 7, name: 'Scanned spring', ions: { calcium: 20, magnesium: 4 }, status: 'live', createdAt: '2026-12-01T00:00:00.000Z' },
    { key: 'built-in-48', source: 'built-in', id: null, name: 'Gerolsteiner', ions: { calcium: 348, magnesium: 108, bicarbonate: 1816 }, metadata: { tds: 2500 }, status: 'live', createdAt: '2026-08-25T00:00:00.000Z' },
  ];
  const calls: Array<{ method: string; path: string; body: unknown; auth: string }> = [];
  const handler = async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const body = request.postData() ? JSON.parse(request.postData()!) : null;
    calls.push({ method: request.method(), path, body, auth: request.headers().authorization ?? '' });
    if (request.method() === 'PUT' && path === '/api/waters-admin/7') {
      waters = waters.map(water => water.id === 7 ? { ...water, name: body.name, ions: body.ions } : water);
    } else if (request.method() === 'POST' && path === '/api/waters-admin/hide') {
      waters = waters.map(water => water.source === 'built-in' && water.name === body.name ? { ...water, status: 'hidden', id: 99 } : water);
    } else if (request.method() === 'DELETE' && path === '/api/waters-admin/99') {
      waters = waters.map(water => water.id === 99 ? { ...water, status: 'live', id: null } : water);
    } else if (request.method() === 'DELETE' && path === '/api/waters-admin/7') {
      waters = waters.filter(water => water.id !== 7);
    } else if (request.method() === 'POST' && path === '/api/waters-admin') {
      waters = [{ key: 'db-8', source: 'database', id: 8, name: body.name, ions: body.ions, status: 'live', createdAt: '2026-12-27T00:00:00.000Z' }, ...waters];
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ waters }) });
  };
  await page.route('**/api/waters-admin', handler);
  await page.route('**/api/waters-admin/**', handler);
  await page.goto('/waters');
  await page.getByLabel('Inbox key').fill('correct horse battery staple');
  await page.getByRole('button', { name: 'Open' }).click();
  const rows = page.getByTestId('water-editor-row');
  await expect(rows).toHaveCount(2);
  expect(calls[0].auth).toBe('Bearer correct horse battery staple');

  // Edit a database water.
  await page.getByRole('button', { name: 'Edit Scanned spring' }).click();
  const form = page.getByTestId('water-editor-form');
  await form.getByLabel('Water name').fill('Scanned spring 2');
  await form.getByLabel('Ca²⁺ in mg/L').fill('22.5');
  await form.getByLabel('Mg²⁺ in mg/L').fill('');
  await form.getByTestId('water-editor-save').click();
  await expect(page.getByRole('heading', { name: 'Scanned spring 2' })).toBeVisible();
  expect(calls.find(call => call.method === 'PUT')?.body).toEqual({ name: 'Scanned spring 2', ions: { calcium: 22.5 }, shared: 'yes' });

  // Editing a built-in water saves a copy that replaces it.
  await page.getByRole('button', { name: 'Edit Gerolsteiner' }).click();
  await form.getByLabel('Na⁺ in mg/L').fill('118');
  await form.getByTestId('water-editor-save').click();
  await expect(form).toHaveCount(0);
  expect(calls.filter(call => call.method === 'POST').at(-1)?.body).toMatchObject({ name: 'Gerolsteiner', replaces: 'Gerolsteiner', ions: { calcium: 348, sodium: 118 } });

  // Hide and restore a built-in water.
  await page.locator('[data-water-key="built-in-48"]').getByRole('button', { name: 'Hide Gerolsteiner' }).click();
  await expect(page.locator('[data-water-key="built-in-48"]')).toContainText('Hidden');
  await page.getByRole('button', { name: 'Restore Gerolsteiner' }).click();
  await expect(page.locator('[data-water-key="built-in-48"]')).not.toContainText('Hidden');

  // Delete asks for a second tap.
  await page.getByRole('button', { name: 'Delete Scanned spring 2' }).click();
  expect(calls.some(call => call.method === 'DELETE' && call.path === '/api/waters-admin/7')).toBe(false);
  await page.getByRole('button', { name: 'Confirm deleting Scanned spring 2' }).click();
  await expect(page.getByRole('heading', { name: 'Scanned spring 2' })).toHaveCount(0);

  // Search filters by name.
  await page.getByLabel('Search waters').fill('gerol');
  await expect(rows).toHaveCount(2);
  await page.getByLabel('Search waters').fill('zzz');
  await expect(page.getByText('No waters match.')).toBeVisible();
});
