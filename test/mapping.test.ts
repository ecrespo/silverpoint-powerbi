// PBI-REQ-003, PBI-REQ-004, PBI-REQ-006, PBI-REQ-011 (PBI-T-04): the data view's table → a binding.
import { describe, expect, test } from 'vitest';
import { assignRoles, mappingLines, rowIndex, tableFrom } from '../src/mapping';
import * as engine from '../vendor/silverpoint-embed.full.mjs';
import { CHARTS } from '../src/roles.generated';

const dataView = (rows: unknown[][], segment?: object) => ({
  metadata: { columns: [], ...(segment ? { segment } : {}) },
  table: {
    columns: [
      { displayName: 'Sum of Sales', queryName: 'Sum(t.Sales)', roles: { values: true }, rolesIndex: { values: [0] } },
      { displayName: 'Region', queryName: 't.Region', roles: { categories: true }, rolesIndex: { categories: [0] } },
      { displayName: 'Sum of Target', queryName: 'Sum(t.Target)', roles: { values: true }, rolesIndex: { values: [1] } },
    ],
    rows,
  },
});

describe('mapping', () => {
  test('the table: rows keyed by field name, wells in their own order', () => {
    const t = tableFrom(dataView([[10, 'East', 12], [8, 'West', 9]]) as never);
    expect(t.rows).toEqual([{ 'Sum of Sales': 10, Region: 'East', 'Sum of Target': 12 }, { 'Sum of Sales': 8, Region: 'West', 'Sum of Target': 9 }]);
    expect(t.categories).toEqual(['Region']);
    expect(t.values).toEqual(['Sum of Sales', 'Sum of Target']);
    expect(t.truncated).toBe(false);
  });

  test('PBI-REQ-011 · a segment in the metadata means more rows exist', () => {
    const t = tableFrom(dataView([[1, 'a', 2]], {}) as never);
    expect(t).toMatchObject({ truncated: true, delivered: 1 });
  });

  test('a field name used twice is made unique', () => {
    const view = dataView([[1, 'a', 2]]);
    view.table.columns[2]!.displayName = 'Sum of Sales';
    expect(tableFrom(view as never).values).toEqual(['Sum of Sales', 'Sum of Sales (2)']);
  });

  test('PBI-REQ-003 · well positions go to roles in the role table\'s order', () => {
    expect(assignRoles(CHARTS['line-chart']!, ['Region'], ['Sales', 'Target'])).toEqual({ roles: { x: 'Region', value: 'Sales', secondary: 'Target' }, missing: [] });
    expect(assignRoles(CHARTS['line-chart']!, ['Region'], ['Sales'])).toEqual({ roles: { x: 'Region', value: 'Sales' }, missing: [] });
  });

  test('a multiple role takes the well\'s remaining fields', () => {
    expect(assignRoles(CHARTS['parallel-coordinates-chart']!, ['Model'], ['Mass', 'Price', 'Power']).roles).toEqual({ label: 'Model', dimensions: ['Mass', 'Price', 'Power'] });
  });

  test('PBI-REQ-004 · missing required roles are named with their well', () => {
    expect(assignRoles(CHARTS['line-chart']!, [], ['Sales']).missing).toEqual([{ role: 'x', well: 'categories' }]);
    expect(assignRoles(CHARTS['bubble-chart']!, ['Name'], ['X']).missing.map((m) => m.role)).toEqual(['y', 'size']);
  });

  test('PBI-REQ-002 · the Chart card lists which position feeds which role', () => {
    const t = (key: string) => ({ 'ui.well.categories': 'Categories', 'ui.well.values': 'Values', 'ui.optional': 'optional', 'role.x': 'X', 'role.value': 'Value', 'role.secondary': 'Secondary' } as Record<string, string>)[key] ?? key;
    expect(mappingLines(CHARTS['line-chart']!, t)).toEqual(['Categories 1 → X', 'Values 1 → Value', 'Values 2 → Secondary (optional)']);
  });

  test('PBI-REQ-008 · the chosen item\'s row is found by its dimension value', () => {
    const rows = [{ Region: 'East', Sales: 1 }, { Region: 'West', Sales: 2 }];
    expect(rowIndex(rows, 'Region', 'West')).toBe(1);
    expect(rowIndex(rows, 'Region', 'North')).toBe(-1);
  });

  test('PBI-REQ-008 · a date dimension is found although the engine hands the item back as an ISO string', () => {
    const rows = [{ Day: new Date('2024-01-01T00:00:00Z'), Sales: 1 }, { Day: new Date('2024-02-01T00:00:00Z'), Sales: 2 }];
    const spec = engine.specFromTable({ chart: 'line-chart', table: { rows }, roles: { x: 'Day', value: 'Sales' }, size: { width: 400, height: 300 }, id: 'p' });
    expect(spec.ok).toBe(true);
    const datum = (spec as { value: { data: Record<string, unknown>[] } }).value.data[1]!;
    expect(rowIndex(rows, 'Day', datum.Day)).toBe(1);
  });
});
