# `silverpoint-powerbi` — Technical design

> Split from `specs/spec-pack.md` (silverpoint feature-007, `repositories/`), content unchanged.

## Design decisions

- **PBI-DD-01 — One visual.** A report author adds one visual from one file; sixty `.pbiviz`
  files would be unmanageable in a tenant.
- **PBI-DD-02 — Generic wells, generated role table.** Power BI fixes `dataRoles` at package time,
  so a visual with a chart picker cannot rename its wells per chart. Two wells cover every tabular
  chart: `scripts/make-capabilities.ts` writes `capabilities.json`'s objects and
  `src/roles.generated.ts` (chart → ordered roles per well) from the host catalog (H-3). PBI-REQ-002
  is what makes the positional mapping legible. *PoC first (PBI-T-02): if the positional mapping
  tests badly with real users, the fallback is one visual per family with exact wells.*
- **PBI-DD-03 — The embed client, not React.** No framework in the bundle; the client is what the
  certification audit will read.
- **PBI-DD-04 — The embed's readout, not the host's tooltip service**, in the first release: it is
  the readout the keyboard reaches (H-5). The tooltip service is reconsidered with report-page
  tooltips.
