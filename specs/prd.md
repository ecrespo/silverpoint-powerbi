# `silverpoint-powerbi` — Prd

> Split from `specs/spec-pack.md` (silverpoint feature-007, `repositories/`), content unchanged.

## Scope

**In:** one visual, a chart picker, generic field wells mapped to each chart's roles, the format
pane, theme and high-contrast, selection, rendering events, a landing page, localisation (en, es).
**Out (first release):** drill-down, bookmarks beyond what properties give for free, report-page
tooltips, AppSource submission.

## Requirements

| ID | Requirement | Priority |
|---|---|---|
| PBI-REQ-001 | THE VISUAL SHALL declare two field wells, *Categories* (grouping, several fields) and *Values* (measures, several fields), and a `table` data view mapping over both. | MUST |
| PBI-REQ-002 | THE FORMAT PANE SHALL offer a *Chart* card with the chart type —every chart of the pinned host catalog whose `binding` is not `none`, grouped by family— and SHALL list, for the chosen chart, which well position feeds which role. | MUST |
| PBI-REQ-003 | THE VISUAL SHALL assign fields to the chosen chart's roles in the order of the generated role table: dimension and temporal roles from *Categories*, measure roles from *Values*, each in catalog order, required roles first. | MUST |
| PBI-REQ-004 | IF a required role has no field, THEN THE VISUAL SHALL show, in place of the chart, a message naming the missing roles and the well each belongs to. | MUST |
| PBI-REQ-005 | THE FORMAT PANE SHALL offer the chosen chart's options, the common view options (title, description, data table) and an *Appearance* card (ground, substrate, mode, palette), generated from the host catalog. | MUST |
| PBI-REQ-006 | THE VISUAL SHALL bind the data view's table with `specFromTable` and draw with the embed client, updating in place on every `update` whose data or settings changed, and resizing with the viewport. | MUST |
| PBI-REQ-007 | WHILE the host reports high contrast, THE VISUAL SHALL draw in `precision` mode; otherwise the default appearance SHALL come from `hostAppearance` over the report theme's background and foreground. | MUST |
| PBI-REQ-008 | WHEN an item is chosen in a chart with a single dimension role, THE VISUAL SHALL select the matching data point through the selection manager, so other visuals cross-highlight; a click on the background SHALL clear it. | SHOULD |
| PBI-REQ-009 | THE VISUAL SHALL call the rendering-started, -finished and -failed events around every draw. | MUST |
| PBI-REQ-010 | WHILE no field is bound, THE VISUAL SHALL show a landing page that says what to drop where. | MUST |
| PBI-REQ-011 | IF the data view's metadata says more rows exist than were delivered, THEN THE VISUAL SHALL show a notice with the delivered count. | MUST |
| PBI-REQ-012 | THE VISUAL SHALL use the `full` engine, so EB Garamond is drawn with no request, and SHALL make none. | MUST |
| PBI-REQ-013 | THE VISUAL'S own strings SHALL be localised through the visuals localisation API, English and Spanish shipped. | MUST |
| PBI-REQ-014 | CI SHALL run the conformance kit against the engine inside the packaged visual's bundle, and the certification audit. | MUST |
