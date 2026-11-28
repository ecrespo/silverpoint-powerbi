// PBI-T-10: the sample report. Every page of samples/samples.json, fed as Power BI would feed it (its
// CSV through the wells in the order the walkthrough gives), draws its chart with the real engine,
// and samples/README.md tells the author exactly those fields, in that order.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as engine from '../vendor/silverpoint-embed.full.mjs';
import { plan } from '../src/draw';
import { assignRoles } from '../src/mapping';
import { CHARTS } from '../src/roles.generated';
import { readState } from '../src/state';

interface Sample { readonly page: string; readonly chart: string; readonly data: string; readonly categories: readonly string[]; readonly values: readonly string[]; readonly dates?: readonly string[]; readonly objects?: Record<string, Record<string, unknown>> }
const samples: Sample[] = JSON.parse(readFileSync('samples/samples.json', 'utf8'));
const walkthrough = readFileSync('samples/README.md', 'utf8');
const t = (k: string) => k;

/** The CSV as Power BI's table data view: Categories fields first, then Values, each in well order. */
function dataView(sample: Sample) {
  const [header, ...lines] = readFileSync(`samples/data/${sample.data}`, 'utf8').trim().split('\n').map((l) => l.split(','));
  const fields = [...sample.categories, ...sample.values];
  const at = fields.map((f) => header!.indexOf(f));
  const cell = (field: string, raw: string): unknown => (sample.dates?.includes(field) ? new Date(`${raw}T00:00:00Z`) : sample.values.includes(field) ? Number(raw) : raw);
  return {
    metadata: { columns: [], objects: { chart: { chartType: sample.chart }, ...sample.objects } },
    table: {
      columns: fields.map((f) => (sample.categories.includes(f) ? { displayName: f, roles: { categories: true }, rolesIndex: { categories: [sample.categories.indexOf(f)] } } : { displayName: f, roles: { values: true }, rolesIndex: { values: [sample.values.indexOf(f)] } })),
      rows: lines.map((l) => fields.map((f, i) => cell(f, l[at[i]!]!))),
    },
  };
}

describe('the sample report', () => {
  test('PBI-T-10 · three pages, among them one with a date dimension (PBI-T-02: three charts)', () => {
    expect(samples).toHaveLength(3);
    expect(new Set(samples.map((s) => s.chart)).size).toBe(3);
    expect(samples.some((s) => (s.dates ?? []).length > 0)).toBe(true);
  });

  for (const sample of samples) {
    describe(sample.page, () => {
      test('every field of the CSV the walkthrough names exists, and every value is a number or a date', () => {
        const view = dataView(sample);
        expect(view.table.rows.length).toBeGreaterThan(3);
        for (const row of view.table.rows) for (const v of row) expect(v === '' || v === undefined || (typeof v === 'number' && Number.isNaN(v)) || (v instanceof Date && Number.isNaN(v.getTime()))).toBe(false);
      });

      test('the wells fill every required role and use every field (PBI-REQ-003)', () => {
        const { roles, missing } = assignRoles(CHARTS[sample.chart]!, sample.categories, sample.values);
        expect(missing).toEqual([]);
        expect(Object.values(roles).flat().sort()).toEqual([...sample.categories, ...sample.values].sort());
      });

      test('the chart draws with the real engine (PBI-REQ-006)', () => {
        const view = dataView(sample);
        const p = plan(engine, view, readState(view.metadata.objects), { background: '#FFFFFF', foreground: '#252423', highContrast: false }, { width: 640, height: 360 }, t);
        expect(p.kind === 'message' ? p.text : p.kind).toBe('chart');
      });

      test('the walkthrough names the page, the chart and the fields in well order', () => {
        const section = walkthrough.split(/^### /m).find((s) => s.startsWith(sample.page));
        expect(section, `samples/README.md has a "### ${sample.page}" section`).toBeDefined();
        expect(section).toContain(`\`${sample.chart}\``);
        expect(section).toContain(`**Categories:** ${sample.categories.map((f) => `\`${f}\``).join(', ')}`);
        expect(section).toContain(`**Values:** ${sample.values.map((f) => `\`${f}\``).join(', ')}`);
      });
    });
  }
});
