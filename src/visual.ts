// The silverpoint visual (PBI-DD-01, PBI-DD-03): one visual, a chart picker, the embed client.
'use strict';
import './../style/visual.less';
import powerbi from 'powerbi-visuals-api';
import { FormattingSettingsService } from 'powerbi-visuals-utils-formattingmodel';
import * as Silverpoint from '../vendor/silverpoint-embed.full.mjs';
import { plan, type Plan } from './draw';
import { formattingModel } from './formatting';
import { rowIndex } from './mapping';
import { readState } from './state';

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import ILocalizationManager = powerbi.extensibility.ILocalizationManager;
import DataView = powerbi.DataView;

export class Visual implements IVisual {
  /** The engine as bundled, for the conformance kit run against the packaged visual (PBI-REQ-014). */
  public static readonly engine = Silverpoint;
  private readonly host: IVisualHost;
  private readonly root: HTMLElement;
  private readonly notice: HTMLElement;
  private readonly target: HTMLElement;
  private readonly selection: ISelectionManager;
  private readonly strings: ILocalizationManager;
  private readonly formatting: FormattingSettingsService;
  private chart: Silverpoint.ChartMount | undefined;
  private dataView: DataView | undefined;
  private last: Plan | undefined;
  /** Set while the click that chose an item bubbles up, so that click does not clear it. */
  private choosing = false;
  private pointed: powerbi.visuals.ISelectionId | undefined;

  constructor(options: VisualConstructorOptions) {
    this.host = options.host;
    this.root = options.element;
    this.strings = this.host.createLocalizationManager();
    this.formatting = new FormattingSettingsService(this.strings);
    this.selection = this.host.createSelectionManager();
    this.notice = document.createElement('p');
    this.notice.className = 'sp-pbi-notice';
    this.notice.setAttribute('role', 'status');
    this.target = document.createElement('div');
    this.target.className = 'sp-pbi-chart';
    this.root.append(this.notice, this.target);
    // PBI-REQ-008: a click that chose no item clears the selection.
    // Power BI's context menu, on the item under the pointer when there is one.
    this.root.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      void this.selection.showContextMenu(this.pointed ?? {}, { x: event.clientX, y: event.clientY });
    });
    this.root.addEventListener('click', () => {
      if (!this.choosing) void this.selection.clear();
    });
  }

  private t = (key: string): string => this.strings.getDisplayName(key) || key;

  public update(options: VisualUpdateOptions): void {
    const events = this.host.eventService;
    events.renderingStarted(options);
    try {
      this.dataView = options.dataViews?.[0];
      const state = readState(this.dataView?.metadata?.objects as never);
      const palette = this.host.colorPalette as powerbi.extensibility.ISandboxExtendedColorPalette;
      const theme = { background: palette.background?.value, foreground: palette.foreground?.value, highContrast: palette.isHighContrast === true };
      this.render(plan(Silverpoint, this.dataView as never, state, theme, options.viewport, this.t));
      events.renderingFinished(options);
    } catch (error) {
      events.renderingFailed(options, error instanceof Error ? error.message : String(error));
    }
  }

  private render(next: Plan): void {
    this.last = next;
    if (next.kind !== 'chart') {
      this.chart?.destroy();
      this.chart = undefined;
      this.target.hidden = true;
      this.notice.hidden = false;
      this.notice.className = `sp-pbi-notice${next.kind === 'landing' ? ' sp-pbi-landing' : ''}`;
      this.notice.textContent = next.kind === 'landing' ? `${this.t('ui.landing.title')}. ${this.t('ui.landing.body')}` : next.text;
      return;
    }
    this.target.hidden = false;
    this.notice.hidden = next.notice === undefined;
    this.notice.className = 'sp-pbi-notice sp-pbi-truncated';
    this.notice.textContent = next.notice ?? '';
    if (this.chart) this.chart.update(next.spec);
    else this.chart = Silverpoint.mount(this.target, next.spec, { onSelect: (item) => this.select(item), onActiveChange: (item) => this.point(item), locale: this.host.locale });
  }

  /** PBI-REQ-008: with one dimension role, the chosen item's row is selected; other visuals cross-highlight. */
  private select(item: Silverpoint.ActiveItem): void {
    const last = this.last;
    const table = this.dataView?.table;
    if (last?.kind !== 'chart' || !last.dimension || !table || !this.host.hostCapabilities.allowInteractions) return;
    const index = rowIndex(last.rows, last.dimension, item.datum[last.dimension]);
    if (index < 0) return;
    this.choosing = true;
    setTimeout(() => (this.choosing = false), 0);
    const id = this.host.createSelectionIdBuilder().withTable(table, index).createSelectionId();
    this.pointed = id;
    void this.selection.select(id);
  }

  /** The item under the pointer or the keyboard, for the context menu. */
  private point(item: Silverpoint.ActiveItem | null): void {
    const last = this.last;
    const table = this.dataView?.table;
    if (!item || last?.kind !== 'chart' || !last.dimension || !table) return void (this.pointed = undefined);
    const index = rowIndex(last.rows, last.dimension, item.datum[last.dimension]);
    this.pointed = index < 0 ? undefined : this.host.createSelectionIdBuilder().withTable(table, index).createSelectionId();
  }

  public getFormattingModel(): powerbi.visuals.FormattingModel {
    const objects = (this.dataView?.metadata?.objects ?? {}) as Record<string, Record<string, unknown>>;
    return this.formatting.buildFormattingModel(formattingModel(readState(objects), objects.appearance ?? {}, this.t));
  }
}
