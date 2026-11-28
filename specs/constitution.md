# `silverpoint-powerbi` — Constitution

> Split from `specs/spec-pack.md` (silverpoint feature-007, `repositories/`), content unchanged.

## Constitution

H-1..H-8, and:

- **PBI-Art. 1 — Certifiable from the first commit.** `capabilities.json` SHALL declare
  `"privileges": []`. THE VISUAL SHALL pass `pbiviz package --certification-audit` and
  `eslint-plugin-powerbi-visuals` in CI, whether or not certification is requested.
- **PBI-Art. 2 — The report's query is the data.** THE VISUAL SHALL bind what the data view holds
  and SHALL tell the user when the data view was truncated by the host's data reduction.

Stack: TypeScript; `powerbi-visuals-tools` (latest) and the latest visuals API; the formatting-model
utilities; Jest; Playwright against a static harness that feeds recorded data views.

## Identity

| Field | Value |
|---|---|
| **Repository** | `github.com/ecrespo/silverpoint-powerbi` |
| **Published as** | `silverpoint.pbiviz` on GitHub Releases; AppSource and certification later (silverpoint D6) |
| **Licence** | MIT |
| **Description** | Power BI custom visual that draws silverpoint charts from report fields. |
| **Draws with** | `@silverpoint/embed` (client and `/hosts`), bundled by `pbiviz` |
| **Wave** | 2 |
| **Ids** | `PBI-REQ-nnn`, `PBI-DD-nn`, `PBI-T-nn` |
| **Status** | `APPROVED` gate-1 pack, 2026-11-20 (user decision); re-read against the released API in T-328 |
