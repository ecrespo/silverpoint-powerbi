// PBI-REQ-002, -003, -004, -011: the data view's table as rows, and the wells' fields assigned to the
// chosen chart's roles by position, through the generated role table. Pure.
import type { CatalogChart } from './catalog-types';

export type Row = Record<string, unknown>;
export type Well = 'categories' | 'values';
export interface TableColumn { readonly displayName: string; readonly roles?: Readonly<Record<string, boolean>>; readonly rolesIndex?: Readonly<Record<string, readonly number[]>> }
export interface TableDataView { readonly metadata?: { readonly segment?: object }; readonly table?: { readonly columns: readonly TableColumn[]; readonly rows?: readonly (readonly unknown[])[] } }
export interface Table { readonly rows: Row[]; readonly categories: string[]; readonly values: string[]; readonly truncated: boolean; readonly delivered: number }

const cell = (value: unknown): unknown => (value === undefined ? null : value);

/** Rows keyed by each column's display name (made unique), and each well's fields in well order. */
export function tableFrom(dataView: TableDataView): Table {
  const columns = dataView.table?.columns ?? [];
  const seen = new Map<string, number>();
  const names = columns.map((c) => {
    const n = (seen.get(c.displayName) ?? 0) + 1;
    seen.set(c.displayName, n);
    return n === 1 ? c.displayName : `${c.displayName} (${n})`;
  });
  const inWell = (well: Well) => columns
    .map((c, i) => ({ name: names[i]!, at: c.rolesIndex?.[well]?.[0] ?? i, on: c.roles?.[well] === true }))
    .filter((c) => c.on)
    .sort((a, b) => a.at - b.at)
    .map((c) => c.name);
  const rows = (dataView.table?.rows ?? []).map((r) => Object.fromEntries(names.map((n, i) => [n, cell(r[i])])));
  return { rows, categories: inWell('categories'), values: inWell('values'), truncated: dataView.metadata?.segment !== undefined, delivered: rows.length };
}

/** Each well's fields to its roles in role-table order; a multiple role takes what is left of its well
 * after keeping one field for each later required role. */
export function assignRoles(chart: CatalogChart, categories: readonly string[], values: readonly string[]): { roles: Record<string, string | string[]>; missing: { role: string; well: Well }[] } {
  const roles: Record<string, string | string[]> = {};
  const missing: { role: string; well: Well }[] = [];
  for (const [well, ids, fields] of [['categories', chart.categories, categories], ['values', chart.values, values]] as const) {
    let at = 0;
    ids.forEach((id, i) => {
      const role = chart.roles.find((r) => r.id === id)!;
      const later = ids.slice(i + 1).filter((l) => chart.roles.find((r) => r.id === l)!.required).length;
      if (role.multiple) {
        const take = Math.max(0, fields.length - at - later);
        if (take > 0) roles[id] = fields.slice(at, at + take);
        at += take;
      } else if (at < fields.length) {
        roles[id] = fields[at++]!;
      }
      if (role.required && roles[id] === undefined) missing.push({ role: id, well });
    });
  }
  return { roles, missing };
}

/** PBI-REQ-002: "Categories 1 → X", one line per role, for the Chart card. */
export function mappingLines(chart: CatalogChart, t: (key: string) => string): string[] {
  const lines: string[] = [];
  for (const well of ['categories', 'values'] as const) {
    chart[well].forEach((id, i) => {
      const role = chart.roles.find((r) => r.id === id)!;
      const position = role.multiple ? `${i + 1}+` : `${i + 1}`;
      lines.push(`${t(`ui.well.${well}`)} ${position} → ${t(`role.${id}`)}${role.required ? '' : ` (${t('ui.optional')})`}`);
    });
  }
  return lines;
}

/** PBI-REQ-008: the row whose dimension holds the chosen item's value. The engine serialises a date to
 * its ISO string, so dates are compared by that string. */
export function rowIndex(rows: readonly Row[], dimension: string, value: unknown): number {
  const key = (v: unknown): unknown => (v instanceof Date ? v.toISOString() : v);
  const wanted = key(value);
  return rows.findIndex((r) => key(r[dimension]) === wanted);
}
