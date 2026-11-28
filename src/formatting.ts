// PBI-REQ-002, PBI-REQ-005 (PBI-T-05): the format pane — a Chart card (type and the well → role
// list), the chosen chart's options, a View card and an Appearance card — built from the role table.
import { formattingSettings } from 'powerbi-visuals-utils-formattingmodel';
import type { CatalogOption } from './catalog-types';
import { mappingLines } from './mapping';
import { APPEARANCE, CHARTS, VIEW_OPTIONS } from './roles.generated';
import type { State } from './state';

type T = (key: string) => string;
type Slice = formattingSettings.Slice;

function slice(option: CatalogOption, current: unknown, t: T): Slice {
  const base = { name: option.name, displayName: t(`option.${option.name}`), description: option.doc.replace(/`/g, '') };
  if (option.kind === 'enum') {
    const items = (option.values ?? []).map((v) => ({ value: v, displayName: t(`value.${v}`) }));
    const value = items.find((i) => i.value === (current ?? option.default)) ?? items[0]!;
    return new formattingSettings.ItemDropdown({ ...base, items, value });
  }
  if (option.kind === 'boolean') return new formattingSettings.ToggleSwitch({ ...base, value: Boolean(current ?? option.default ?? false) });
  return new formattingSettings.TextInput({ ...base, placeholder: option.default === undefined ? '' : String(option.default), value: current === undefined ? '' : String(current) });
}

class Card extends formattingSettings.SimpleCard {
  constructor(name: string, displayName: string, slices: Slice[]) {
    super();
    this.name = name;
    this.displayName = displayName;
    this.slices = slices;
  }
}

export function formattingModel(state: State, stored: Readonly<Record<string, unknown>>, t: T): formattingSettings.Model {
  const chart = CHARTS[state.chart]!;
  const charts = Object.values(CHARTS);
  const types = charts.map((c) => ({ value: c.slug, displayName: `${t(`family.${c.family}`)} · ${t(`chart.${c.slug}`)}` }));
  const cards: Card[] = [
    new Card('chart', t('ui.card.chart'), [
      new formattingSettings.ItemDropdown({ name: 'chartType', displayName: t('ui.card.chartType'), items: types, value: types.find((i) => i.value === state.chart)! }),
      new formattingSettings.ReadOnlyText({ name: 'mapping', displayName: t('ui.card.mapping'), value: mappingLines(chart, t).join('\n') }),
    ]),
  ];
  if (chart.options.length > 0) cards.push(new Card(chart.object, `${t('ui.card.options')}: ${t(`chart.${chart.slug}`)}`, chart.options.map((o) => slice(o, state.options[o.name], t))));
  cards.push(new Card('view', t('ui.card.view'), VIEW_OPTIONS.map((o) => slice(o, state.view[o.name], t))));
  const auto = { value: 'auto', displayName: t('ui.default') };
  const enumSlice = (name: string, prefix: string, ids: readonly string[]) => {
    const items = [auto, ...ids.map((id) => ({ value: id, displayName: t(`${prefix}.${id}`) }))];
    return new formattingSettings.ItemDropdown({ name, displayName: t(`ui.appearance.${name}`), items, value: items.find((i) => i.value === (stored[name] ?? 'auto')) ?? auto });
  };
  cards.push(new Card('appearance', t('ui.card.appearance'), [
    ...(['ground', 'substrate', 'mode', 'palette'] as const).map((name) => enumSlice(name, name, APPEARANCE[name])),
  ]));
  const model = new formattingSettings.Model();
  model.cards = cards;
  return model;
}
