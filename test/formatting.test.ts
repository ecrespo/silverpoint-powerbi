// PBI-REQ-002, PBI-REQ-005 (PBI-T-05): the formatting model for the chosen chart.
import { readFileSync } from 'node:fs';
import { FormattingSettingsService } from 'powerbi-visuals-utils-formattingmodel';
import { describe, expect, test } from 'vitest';
import { formattingModel } from '../src/formatting';
import { readState } from '../src/state';

const t = (k: string) => k;

describe('formatting model', () => {
  const objects = { chart: { chartType: 'line-chart' }, oLineChart: { curve: 'step' }, appearance: { palette: 'sepia' } };
  const model = new FormattingSettingsService().buildFormattingModel(formattingModel(readState(objects), objects.appearance, t));
  const card = (uid: string) => model.cards.find((c) => c.uid.startsWith(uid))!;

  test('cards: Chart, the chart\'s options, View, Appearance', () => {
    expect(model.cards.map((c) => c.displayName)).toEqual(['ui.card.chart', 'ui.card.options: chart.line-chart', 'ui.card.view', 'ui.card.appearance']);
  });

  test('PBI-REQ-002 · the Chart card has the type and the well → role list', () => {
    const slices = JSON.stringify(card('chart'));
    expect(slices).toContain('"value":"line-chart"');
    expect(slices).toContain('ui.well.categories 1 → role.x');
  });

  test('PBI-REQ-002 · the format pane lists the chart types grouped by family, in capabilities.json\'s order', () => {
    const caps = JSON.parse(readFileSync('capabilities.json', 'utf8'));
    const expected = caps.objects.chart.properties.chartType.type.enumeration.map((i: { value: string }) => i.value);
    const items = (card('chart') as unknown as { groups: { slices: { control: { properties: { items: { value: string }[] } } }[] }[] }).groups[0]!.slices[0]!.control.properties.items;
    expect(items.map((i) => i.value)).toEqual(expected);
  });

  test('PBI-REQ-005 · stored values come back; the appearance defaults to auto', () => {
    expect(JSON.stringify(card('oLineChart'))).toContain('"value":"step"');
    const appearance = JSON.stringify(card('appearance'));
    expect(appearance).toContain('"value":"sepia"');
    expect(appearance).toContain('"value":"auto"');
  });
});
