// PBI-REQ-005: the format pane's stored values (dataView.metadata.objects) as the visual's state:
// the chart, its options, the view options and the appearance. "auto" and empty mean "not set".
import { CHARTS, VIEW_OPTIONS } from './roles.generated';
import type { CatalogOption } from './catalog-types';

export type Objects = Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>>;
export interface State {
  readonly chart: string;
  readonly options: Readonly<Record<string, unknown>>;
  readonly view: Readonly<Record<string, unknown>>;
  readonly appearance: Readonly<Record<string, string>>;
}
export const DEFAULT_CHART = 'bar-chart';

function typed(option: CatalogOption, raw: unknown): unknown {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (option.kind === 'number') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }
  if (option.kind === 'enum' && !(option.values ?? []).includes(String(raw))) return undefined;
  return raw;
}

function values(options: readonly CatalogOption[], stored: Readonly<Record<string, unknown>> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const option of options) {
    const v = typed(option, stored?.[option.name]);
    if (v !== undefined) out[option.name] = v;
  }
  return out;
}

export function readState(objects: Objects | undefined): State {
  const picked = objects?.chart?.chartType;
  const chart = typeof picked === 'string' && CHARTS[picked] ? picked : DEFAULT_CHART;
  const entry = CHARTS[chart]!;
  const appearance: Record<string, string> = {};
  for (const key of ['ground', 'substrate', 'mode', 'palette']) {
    const v = objects?.appearance?.[key];
    if (typeof v === 'string' && v !== '' && v !== 'auto') appearance[key] = v;
  }
  return { chart, options: values(entry.options, objects?.[entry.object]), view: values(VIEW_OPTIONS, objects?.view), appearance };
}
