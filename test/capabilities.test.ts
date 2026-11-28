// PBI-REQ-001, PBI-REQ-002, PBI-REQ-005, PBI-Art. 1, H-3 (PBI-T-03): capabilities.json and the role
// table, generated from the pinned host catalog.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { CHARTS } from '../src/roles.generated';

const caps = JSON.parse(readFileSync('capabilities.json', 'utf8'));
const catalog = JSON.parse(readFileSync('vendor/host-catalog.json', 'utf8'));
const bindable = catalog.charts.filter((c: { binding: string }) => c.binding !== 'none');

describe('capabilities', () => {
  test('PBI-Art. 1 · no privileges', () => expect(caps.privileges).toEqual([]));

  test('PBI-REQ-001 · two wells and a table mapping over both', () => {
    expect(caps.dataRoles).toEqual([
      expect.objectContaining({ name: 'categories', kind: 'Grouping' }),
      expect.objectContaining({ name: 'values', kind: 'Measure' }),
    ]);
    expect(caps.dataViewMappings[0].table.rows.select).toEqual([{ for: { in: 'categories' } }, { for: { in: 'values' } }]);
    expect(caps.dataViewMappings[0].table.rows.dataReductionAlgorithm.top.count).toBeGreaterThan(0);
  });

  test('PBI-REQ-002 · the chart type lists every bindable chart, grouped by family', () => {
    const items = caps.objects.chart.properties.chartType.type.enumeration;
    expect(items.map((i: { value: string }) => i.value).sort()).toEqual(bindable.map((c: { slug: string }) => c.slug).sort());
    const families = items.map((i: { value: string }) => CHARTS[i.value]!.family);
    expect(families).toEqual([...families].sort((a, b) => families.indexOf(a) - families.indexOf(b)));
    expect(new Set(families).size).toBe(new Set(families.filter((f: string, i: number) => f !== families[i - 1])).size);
  });

  test('PBI-REQ-005 · per chart an options object; a view object; an appearance object', () => {
    for (const chart of bindable) {
      const object = caps.objects[CHARTS[chart.slug]!.object];
      for (const option of chart.options) expect(object.properties[option.name], `${chart.slug}.${option.name}`).toBeDefined();
    }
    expect(Object.keys(caps.objects.view.properties)).toEqual(['title', 'description', 'dataTable']);
    expect(Object.keys(caps.objects.appearance.properties)).toEqual(['ground', 'substrate', 'mode', 'palette']);
    expect(caps.objects.appearance.properties.ground.type.enumeration[0].value).toBe('auto');
  });

  test('PBI-REQ-003 · the role table: dimensions from Categories, measures from Values, required first', () => {
    expect(CHARTS['line-chart']).toMatchObject({ categories: ['x'], values: ['value', 'secondary'] });
    expect(CHARTS['bubble-chart']!.values.slice(0, 2)).toEqual(['x', 'y']);
    for (const chart of Object.values(CHARTS)) {
      const required = (ids: readonly string[]) => ids.map((id) => chart.roles.find((r) => r.id === id)!.required);
      for (const well of [chart.categories, chart.values]) {
        const flags = required(well);
        expect(flags).toEqual([...flags].sort((a, b) => Number(b) - Number(a)));
      }
    }
  });

  test('H-3 · the generated files are current', () => {
    expect(() => execFileSync('node', ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', 'scripts/make-capabilities.ts', '--check'], { stdio: 'pipe' })).not.toThrow();
  });
});
