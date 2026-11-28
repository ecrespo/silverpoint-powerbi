# PBI-T-02 — the engine inside a visual

Measured on the packaged visual (`pbiviz package`, powerbi-visuals-tools 7.2.1, API 5.11.1) and in the
static harness (`harness/`, Chromium), **not yet in Power BI Desktop or the service**: the sandboxed
iframe's behaviour (fonts through `FontFace`, `adoptedStyleSheets`) and the positional mapping with
real authors are the open half of this task.

| Question | Answer so far |
|---|---|
| Size of the `.pbiviz` | 224 KB compressed; the visual's script is 633 KB |
| Requests | none (`--certification-audit`: "No external requests found in the visual") |
| Fonts | EB Garamond loads from the bundle (`document.fonts`, harness) |
| Styles | the embed adopts its stylesheet; no `<link>`, no request |
| Positional mapping | the Chart card lists *well position → role* for the chosen chart (PBI-REQ-002) |
| Fit | the chart is drawn `bare`: the embed's `height` is the drawing area, so `bare` fills the viewport exactly; the visual's own title and frame are Power BI's |
