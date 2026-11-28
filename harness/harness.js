// A fake Power BI host for the packaged visual (PBI-T-09): records the events, selections and
// context menus the visual asks for, and feeds it recorded data views through window.__update(view, ...).
(() => {
  const log = (window.__log = []);
  const host = (window.__host = {
    locale: 'en-US',
    colorPalette: { background: { value: '#FFFFFF' }, foreground: { value: '#252423' }, isHighContrast: false },
    hostCapabilities: { allowInteractions: true },
    eventService: {
      renderingStarted: () => log.push('started'),
      renderingFinished: () => log.push('finished'),
      renderingFailed: (_o, reason) => log.push(`failed: ${reason}`),
    },
    createLocalizationManager: () => ({ getDisplayName: (key) => (window.__strings[host.locale.startsWith('es') ? 'es-ES' : 'en-US'] || {})[key] || key }),
    createSelectionManager: () => ({
      select: async (id) => log.push({ select: id }),
      clear: async () => log.push('clear'),
      showContextMenu: async (id) => log.push({ contextMenu: id }),
    }),
    createSelectionIdBuilder: () => {
      const id = {};
      const builder = { withTable: (_t, row) => ((id.row = row), builder), createSelectionId: () => ({ ...id }) };
      return builder;
    },
  });
  let visual;
  window.__update = (dataView, viewport = { width: 640, height: 360 }) => {
    const plugin = window.powerbi.visuals.plugins[window.__guid];
    visual ??= plugin.create({ element: document.getElementById('visual'), host });
    window.__visual = visual;
    visual.update({ dataViews: dataView ? [dataView] : [], viewport, type: 2 });
  };
})();
