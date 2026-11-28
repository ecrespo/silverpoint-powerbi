// PBI-REQ-004..014, H-4, H-5 (PBI-T-06, -07, -09): the packaged visual, in Chromium, fed recorded
// data views by a fake host.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const view = (name: string) => JSON.parse(readFileSync(`harness/dataviews/${name}.json`, 'utf8'));
type Win = { __update: (v: unknown, size?: object) => void; __log: unknown[]; __host: { locale: string; colorPalette: { isHighContrast: boolean } } };

async function open(page: Page): Promise<string[]> {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('index.html');
  return requests;
}
const update = (page: Page, v: unknown, size?: object) => page.evaluate(([dv, s]) => (window as unknown as Win).__update(dv, s as object), [v, size] as const);
const log = (page: Page) => page.evaluate(() => (window as unknown as Win).__log);

test('PBI-REQ-006 · PBI-REQ-009 · PBI-REQ-012 · draws a recorded data view, with rendering events and no request', async ({ page, baseURL }) => {
  const requests = await open(page);
  await update(page, view('bar'));
  await expect(page.locator('#visual .sp-root svg.sp-chart')).toHaveCount(1);
  await expect(page.locator('#visual .sp-root')).toHaveAttribute('aria-label', /Sales by region/);
  expect(await log(page)).toEqual(['started', 'finished']);
  expect(requests.filter((u) => !u.startsWith(baseURL!))).toEqual([]);
  const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.family.includes('EB Garamond') && f.status === 'loaded').length; });
  expect(fonts).toBeGreaterThan(0);
});

test('PBI-REQ-006 · updates in place and follows the viewport', async ({ page }) => {
  await open(page);
  await update(page, view('bar'));
  await update(page, view('bar'), { width: 400, height: 300 });
  await expect(page.locator('#visual svg.sp-chart')).toHaveAttribute('width', '400');
  await expect(page.locator('#visual svg.sp-chart')).toHaveAttribute('height', '300');
  await expect(page.locator('#visual .sp-root')).toHaveCount(1);
});

test('PBI-REQ-010 · PBI-REQ-004 · the landing page, then the missing role named with its well', async ({ page }) => {
  await open(page);
  await update(page, null);
  await expect(page.locator('.sp-pbi-landing')).toContainText('Drop fields on Categories and Values');
  const v = view('bar');
  v.table.columns = v.table.columns.slice(0, 1);
  v.table.rows = v.table.rows.map((r: unknown[]) => r.slice(0, 1));
  await update(page, v);
  await expect(page.locator('.sp-pbi-notice')).toHaveText('Missing fields for Value (Values).');
});

test('PBI-REQ-011 · a truncated data view shows the delivered count', async ({ page }) => {
  await open(page);
  await update(page, view('line-truncated'));
  await expect(page.locator('.sp-pbi-truncated')).toHaveText('Showing the first 4 rows; the query has more.');
});

test('PBI-REQ-007 · high contrast draws in precision', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { (window as unknown as Win).__host.colorPalette.isHighContrast = true; });
  await update(page, view('bar'));
  await expect(page.locator('#visual svg.sp-chart')).toHaveAttribute('data-mode', 'precision');
});

test('PBI-REQ-008 · H-5 · keyboard reading; Enter selects the row; a background click clears', async ({ page }) => {
  await open(page);
  await update(page, view('bar'));
  const root = page.locator('#visual .sp-root');
  await root.focus();
  const live = page.locator('#visual .sp-live');
  await expect(live).not.toHaveText('');
  const first = await live.textContent();
  await page.keyboard.press('ArrowRight');
  await expect(live).not.toHaveText(first ?? '');
  await page.keyboard.press('Enter');
  await expect.poll(() => log(page)).toContainEqual({ select: { row: 1 } });
  await page.locator('#visual').click({ position: { x: 2, y: 2 } });
  await expect.poll(() => log(page)).toContain('clear');
  expect((await new AxeBuilder({ page }).include('#visual').analyze()).violations).toEqual([]);
});

test('PBI-REQ-008 · a date dimension: Enter selects the row of the chosen day', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    // Power BI delivers a date column as Date objects, which JSON cannot record.
    const day = (d: string) => new Date(`${d}T00:00:00Z`);
    (window as unknown as Win).__update({
      metadata: { columns: [], objects: { chart: { chartType: 'line-chart' } } },
      table: {
        columns: [{ displayName: 'Day', roles: { categories: true }, rolesIndex: { categories: [0] } }, { displayName: 'Visits', roles: { values: true }, rolesIndex: { values: [0] } }],
        rows: [[day('2024-01-01'), 10], [day('2024-01-02'), 14], [day('2024-01-03'), 11]],
      },
    });
  });
  await page.locator('#visual .sp-root').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(() => log(page)).toContainEqual({ select: { row: 1 } });
});

test('PBI-REQ-013 · the visual\'s strings in Spanish', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { (window as unknown as Win).__host.locale = 'es-ES'; });
  await update(page, null);
  await expect(page.locator('.sp-pbi-landing')).toContainText('Arrastre campos a Categorías y Valores');
});

test('PBI-REQ-014 · H-4 · the conformance kit against the engine inside the packaged bundle', async ({ page }) => {
  const cases = JSON.parse(readFileSync('vendor/conformance.json', 'utf8'));
  await open(page);
  await update(page, view('bar'));
  const result = await page.evaluate(async (c) => {
    const visual = (window as unknown as { __visual: { constructor: { engine: { conformance: (r: (s: unknown) => string, h: undefined, c: unknown) => Promise<{ passed: number; failed: unknown[] }>; renderToSVG: (s: unknown) => { value: { svg: string } } } } } }).__visual;
    const engine = visual.constructor.engine;
    return engine.conformance((spec) => engine.renderToSVG(spec).value.svg, undefined, c);
  }, cases);
  console.log(`conformance ${cases.version} (packaged visual): ${result.passed} passed, ${result.failed.length} failed`);
  expect(result.failed).toEqual([]);
});
