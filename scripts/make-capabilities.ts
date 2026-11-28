// PBI-DD-02, H-3 (PBI-T-03, PBI-T-08): from vendor/host-catalog.json — capabilities.json (wells, the
// table mapping, the format pane's objects), src/roles.generated.ts (chart → ordered roles per well)
// and the two resjson string files (en-US from the catalog, es-ES from locales/es.json). `--check`
// fails when a written file differs from a fresh generation.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

interface Role { id: string; prop: string | null; label: string; kind: string; dataType: string; required: boolean; multiple: boolean }
interface Option { name: string; label: string; doc: string; kind: string; values?: string[]; default?: unknown }
interface Chart { slug: string; title: string; family: string; summary: string; binding: string; roles: Role[]; options: Option[] }
interface Catalog { version: string; appearance: { grounds: { name: string; label: string; substrates: { name: string; label: string }[] }[]; modes: { name: string; label: string }[]; palettes: { name: string; label: string }[] }; common: Option[]; charts: Chart[] }

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** PBI-OQ-2: rows requested from the host; the embed refuses specs over 2 MB, about 30,000 short rows. */
export const ROW_LIMIT = 10_000;
const VIEW = ['title', 'description', 'dataTable'];
const FAMILY_ORDER = ['bars', 'lines', 'areas', 'points-grids', 'radial', 'distributions-comparisons', 'hierarchies-dimensions', 'flows', 'fields-networks'];

const words = (s: string): string => s.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const pascal = (s: string): string => s.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());
export const objectName = (slug: string): string => `o${pascal(slug)}`;
const bindable = (catalog: Catalog): Chart[] => catalog.charts.filter((c) => c.binding !== 'none');
/** PBI-REQ-002: the chart picker's order — by family, then title — for capabilities.json and the format pane. */
const ordered = (catalog: Catalog): Chart[] => [...bindable(catalog)].sort((a, b) => FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family) || a.title.localeCompare(b.title));

/** Every translatable key of the catalog with its English text (silverpoint OQ-H4: hosts translate). */
export function catalogKeys(catalog: Catalog): Record<string, string> {
  const keys: Record<string, string> = {};
  for (const chart of bindable(catalog)) {
    keys[`chart.${chart.slug}`] = chart.title;
    keys[`family.${chart.family}`] = words(chart.family);
    for (const role of chart.roles) keys[`role.${role.id}`] = role.label;
  }
  for (const option of [...bindable(catalog).flatMap((c) => c.options), ...catalog.common]) {
    keys[`option.${option.name}`] = option.label;
    for (const value of option.values ?? []) keys[`value.${value}`] = words(value);
  }
  for (const ground of catalog.appearance.grounds) {
    keys[`ground.${ground.name}`] = ground.label;
    for (const s of ground.substrates) keys[`substrate.${s.name}`] = s.label;
  }
  for (const m of catalog.appearance.modes) keys[`mode.${m.name}`] = m.label;
  for (const p of catalog.appearance.palettes) keys[`palette.${p.name}`] = p.label;
  return keys;
}

/** Roles per well: dimension and temporal roles feed Categories, measures Values; required first. */
function wells(chart: Chart): { categories: string[]; values: string[] } {
  const order = (roles: Role[]) => [...roles.filter((r) => r.required), ...roles.filter((r) => !r.required)].map((r) => r.id);
  return { categories: order(chart.roles.filter((r) => r.kind !== 'measure')), values: order(chart.roles.filter((r) => r.kind === 'measure')) };
}

function propertyType(option: Option): object {
  if (option.kind === 'enum') return { enumeration: (option.values ?? []).map((v) => ({ value: v, displayNameKey: `value.${v}`, displayName: words(v) })) };
  if (option.kind === 'boolean') return { bool: true };
  return { text: true }; // numbers too: a text box can be left empty ("the chart's default")
}

export function capabilities(catalog: Catalog): object {
  const charts = ordered(catalog);
  const auto = { value: 'auto', displayNameKey: 'ui.default', displayName: 'Default' };
  const enumOf = (prefix: string, items: { name: string; label: string }[]) => ({ enumeration: [auto, ...items.map((i) => ({ value: i.name, displayNameKey: `${prefix}.${i.name}`, displayName: i.label }))] });
  const substrates = [...new Map(catalog.appearance.grounds.flatMap((g) => g.substrates.map((s) => [s.name, s] as const))).values()];
  const objects: Record<string, object> = {
    chart: { displayNameKey: 'ui.card.chart', displayName: 'Chart', properties: { chartType: { displayNameKey: 'ui.card.chartType', displayName: 'Chart type', type: { enumeration: charts.map((c) => ({ value: c.slug, displayNameKey: `chart.${c.slug}`, displayName: `${words(c.family)} · ${c.title}` })) } } } },
    view: { displayNameKey: 'ui.card.view', displayName: 'View', properties: Object.fromEntries(VIEW.map((name) => { const o = catalog.common.find((c) => c.name === name)!; return [name, { displayNameKey: `option.${name}`, displayName: o.label, type: propertyType(o) }]; })) },
    appearance: {
      displayNameKey: 'ui.card.appearance',
      displayName: 'Appearance',
      properties: {
        ground: { displayNameKey: 'ui.appearance.ground', displayName: 'Ground', type: enumOf('ground', catalog.appearance.grounds) },
        substrate: { displayNameKey: 'ui.appearance.substrate', displayName: 'Substrate', type: enumOf('substrate', substrates) },
        mode: { displayNameKey: 'ui.appearance.mode', displayName: 'Mode', type: enumOf('mode', catalog.appearance.modes) },
        palette: { displayNameKey: 'ui.appearance.palette', displayName: 'Palette', type: enumOf('palette', catalog.appearance.palettes) },
      },
    },
  };
  for (const chart of charts) {
    objects[objectName(chart.slug)] = { displayNameKey: 'ui.card.options', displayName: `${chart.title} options`, properties: Object.fromEntries(chart.options.map((o) => [o.name, { displayNameKey: `option.${o.name}`, displayName: o.label, type: propertyType(o) }])) };
  }
  return {
    dataRoles: [
      { displayNameKey: 'ui.well.categories', displayName: 'Categories', name: 'categories', kind: 'Grouping' },
      { displayNameKey: 'ui.well.values', displayName: 'Values', name: 'values', kind: 'Measure' },
    ],
    dataViewMappings: [{ table: { rows: { select: [{ for: { in: 'categories' } }, { for: { in: 'values' } }], dataReductionAlgorithm: { top: { count: ROW_LIMIT } } } } }],
    objects,
    supportsHighlight: false,
    supportsLandingPage: true,
    supportsEmptyDataView: true,
    supportsMultiVisualSelection: true,
    supportsKeyboardFocus: true,
    privileges: [],
  };
}

export function rolesModule(catalog: Catalog): string {
  const charts = Object.fromEntries(ordered(catalog).map((c) => [c.slug, { slug: c.slug, title: c.title, family: c.family, object: objectName(c.slug), roles: c.roles, options: c.options, ...wells(c) }]));
  return [
    `// Generated by scripts/make-capabilities.ts from host catalog ${catalog.version}. Do not edit (H-3).`,
    "import type { CatalogChart, CatalogOption } from './catalog-types';",
    '',
    `export const ENGINE_VERSION = ${JSON.stringify(catalog.version)};`,
    `export const APPEARANCE = ${JSON.stringify({ ground: catalog.appearance.grounds.map((g) => g.name), substrate: [...new Set(catalog.appearance.grounds.flatMap((g) => g.substrates.map((x) => x.name)))], mode: catalog.appearance.modes.map((m) => m.name), palette: catalog.appearance.palettes.map((p) => p.name) })} as const;`,
    `export const VIEW_OPTIONS: readonly CatalogOption[] = ${JSON.stringify(VIEW.map((n) => catalog.common.find((c) => c.name === n)), null, 2)};`,
    `export const CHARTS: Readonly<Record<string, CatalogChart>> = ${JSON.stringify(charts, null, 2)};`,
    '',
  ].join('\n');
}

function outputs(): Map<string, string> {
  const catalog = JSON.parse(readFileSync(`${ROOT}vendor/host-catalog.json`, 'utf8')) as Catalog;
  const ui = JSON.parse(readFileSync(`${ROOT}locales/en.ui.json`, 'utf8'));
  const es = JSON.parse(readFileSync(`${ROOT}locales/es.json`, 'utf8'));
  const en = { ...catalogKeys(catalog), ...ui };
  const missing = Object.keys(en).filter((k) => !es[k]);
  if (missing.length > 0) throw new Error(`locales/es.json lacks: ${missing.join(', ')}`);
  const sorted = (o: Record<string, string>) => `${JSON.stringify(Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])), null, 2)}\n`;
  return new Map([
    ['capabilities.json', `${JSON.stringify(capabilities(catalog), null, 2)}\n`],
    ['src/roles.generated.ts', rolesModule(catalog)],
    ['stringResources/en-US/resources.resjson', sorted(en)],
    ['stringResources/es-ES/resources.resjson', sorted(Object.fromEntries(Object.keys(en).map((k) => [k, es[k]])))],
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = outputs();
  if (process.argv.includes('--check')) {
    const stale = [...files].filter(([p, text]) => { try { return readFileSync(`${ROOT}${p}`, 'utf8') !== text; } catch { return true; } }).map(([p]) => p);
    if (stale.length) { console.log(`stale: ${stale.join(', ')} — run \`npm run generate\``); process.exit(1); }
    console.log('capabilities, role table and strings current');
  } else {
    for (const [p, text] of files) writeFileSync(`${ROOT}${p}`, text);
    console.log(`wrote ${[...files.keys()].join(', ')}`);
  }
}
