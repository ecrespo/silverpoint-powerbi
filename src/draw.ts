// What one update draws (PBI-REQ-004, -006, -007, -010, -011), apart from the Power BI host so it can
// be tested with a recorded data view: a landing page, a missing-fields message, or a chart spec.
import { assignRoles, tableFrom, type TableDataView } from './mapping';
import { CHARTS } from './roles.generated';
import type { State } from './state';

export interface Theme { readonly background?: string; readonly foreground?: string; readonly highContrast: boolean }
export interface Engine {
  specFromTable(binding: object): { ok: true; value: Record<string, unknown> & { chart: string } } | { ok: false; error: { kind: string } };
  specErrorMessage(error: { kind: string }): string;
  hostAppearance(host: Theme): { ground: string; substrate: string; mode: 'ink' | 'precision' };
}
export type Plan =
  | { readonly kind: 'landing' }
  | { readonly kind: 'message'; readonly text: string }
  | { readonly kind: 'chart'; readonly spec: Record<string, unknown> & { chart: string }; readonly notice?: string; readonly rows: readonly Record<string, unknown>[]; readonly dimension?: string };

export function plan(engine: Engine, dataView: TableDataView | undefined, state: State, theme: Theme, size: { width: number; height: number }, t: (key: string) => string): Plan {
  const table = tableFrom(dataView ?? {});
  if (table.categories.length + table.values.length === 0) return { kind: 'landing' };
  const chart = CHARTS[state.chart]!;
  const { roles, missing } = assignRoles(chart, table.categories, table.values);
  if (missing.length > 0) {
    const names = missing.map((m) => `${t(`role.${m.role}`)} (${t(`ui.well.${m.well}`)})`).join(', ');
    return { kind: 'message', text: t('ui.missing').replace('{roles}', names) };
  }
  // PBI-REQ-007: the report theme gives the default appearance; high contrast always means precision.
  const host = engine.hostAppearance(theme);
  const appearance = { ground: host.ground, substrate: host.substrate, mode: host.mode, ...state.appearance, ...(theme.highContrast ? { mode: 'precision' } : {}) };
  const result = engine.specFromTable({
    chart: chart.slug,
    table: { rows: table.rows },
    roles,
    // A visual's frame and title are Power BI's own: the chart is drawn bare, filling the viewport exactly.
    options: { chrome: 'bare', ...state.view, ...state.options },
    appearance,
    size: { width: Math.max(1, Math.floor(size.width)), height: Math.max(1, Math.floor(size.height)) },
    id: `powerbi-${chart.slug}`,
  });
  if ('error' in result) return { kind: 'message', text: engine.specErrorMessage(result.error) };
  const dimensions = chart.roles.filter((r) => r.kind !== 'measure' && typeof roles[r.id] === 'string');
  return {
    kind: 'chart',
    spec: result.value,
    rows: table.rows,
    ...(dimensions.length === 1 ? { dimension: roles[dimensions[0]!.id] as string } : {}),
    ...(table.truncated ? { notice: t('ui.truncated').replace('{count}', String(table.delivered)) } : {}),
  };
}
