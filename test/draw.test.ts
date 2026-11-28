// PBI-REQ-004, -006, -007, -010, -011 (PBI-T-04, PBI-T-06): one update's plan, with the real engine.
import { describe, expect, test } from 'vitest';
import * as engine from '../vendor/silverpoint-embed.full.mjs';
import { plan } from '../src/draw';
import { readState } from '../src/state';

const en: Record<string, string> = { 'ui.missing': 'Missing fields for {roles}.', 'ui.truncated': 'Showing the first {count} rows; the query has more.', 'ui.well.categories': 'Categories', 'ui.well.values': 'Values', 'role.value': 'Value', 'role.x': 'X' };
const t = (k: string) => en[k] ?? k;
const view = (segment?: object) => ({
  metadata: segment ? { segment } : {},
  table: {
    columns: [{ displayName: 'Region', roles: { categories: true } }, { displayName: 'Sales', roles: { values: true } }],
    rows: [['East', 12], ['West', 9]],
  },
});
const light = { background: '#FFFFFF', foreground: '#252423', highContrast: false };
const size = { width: 400, height: 300 };

describe('plan', () => {
  test('PBI-REQ-010 · no field bound → the landing page', () => {
    expect(plan(engine, undefined, readState(undefined), light, size, t)).toEqual({ kind: 'landing' });
    expect(plan(engine, { table: { columns: [], rows: [] } }, readState(undefined), light, size, t)).toEqual({ kind: 'landing' });
  });

  test('PBI-REQ-004 · a missing required role is named with its well', () => {
    const only = { table: { columns: [{ displayName: 'Region', roles: { categories: true } }], rows: [['East']] } };
    expect(plan(engine, only, readState(undefined), light, size, t)).toEqual({ kind: 'message', text: 'Missing fields for Value (Values).' });
  });

  test('PBI-REQ-006 · a spec bound with specFromTable, sized to the viewport', () => {
    const p = plan(engine, view(), readState({ chart: { chartType: 'bar-chart' }, oBarChart: { orientation: 'rows' }, view: { title: 'Sales' } }), light, size, t);
    expect(p.kind).toBe('chart');
    if (p.kind !== 'chart') return;
    expect(p.spec).toMatchObject({ chart: 'bar-chart', data: [{ Region: 'East', Sales: 12 }, { Region: 'West', Sales: 9 }], props: { title: 'Sales', orientation: 'rows', xKey: 'Region', valueKey: 'Sales' }, width: 400, height: 300 });
    expect(p.dimension).toBe('Region');
    expect(p.notice).toBeUndefined();
  });

  test('PBI-REQ-007 · the theme gives the appearance; high contrast forces precision over a stored mode', () => {
    const dark = plan(engine, view(), readState(undefined), { background: '#1B1B1B', foreground: '#FFFFFF', highContrast: false }, size, t);
    const light2 = plan(engine, view(), readState(undefined), light, size, t);
    expect(dark.kind === 'chart' && light2.kind === 'chart' && dark.spec.substrate !== light2.spec.substrate).toBe(true);
    const hc = plan(engine, view(), readState({ appearance: { mode: 'ink', ground: 'cyanotype' } }), { ...light, highContrast: true }, size, t);
    expect(hc.kind === 'chart' && hc.spec).toMatchObject({ mode: 'precision', ground: 'cyanotype' });
  });

  test('PBI-REQ-011 · a truncated data view gets a notice with the delivered count', () => {
    const p = plan(engine, view({}), readState(undefined), light, size, t);
    expect(p.kind === 'chart' && p.notice).toBe('Showing the first 2 rows; the query has more.');
  });
});

describe('state', () => {
  test('stored values typed; auto, empty and unknown values dropped; an unknown chart falls back', () => {
    expect(readState({ chart: { chartType: 'nope' } }).chart).toBe('bar-chart');
    const s = readState({ chart: { chartType: 'histogram-chart' }, oHistogramChart: { binSize: '5', cumulative: true }, appearance: { ground: 'auto', palette: 'sepia' }, view: { title: '' } });
    expect(s.options).toMatchObject({ cumulative: true });
    expect(s.appearance).toEqual({ palette: 'sepia' });
    expect(s.view).toEqual({});
  });
});
