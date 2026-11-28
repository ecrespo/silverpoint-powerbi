# `silverpoint-powerbi` — Tasks

> Split from `specs/spec-pack.md` (silverpoint feature-007, `repositories/`), content unchanged.

## Tasks

- [x] **PBI-T-01** Split this pack into `specs/`; `CLAUDE.md`; `pbiviz new`; the lint and audit in CI. Stop for review. *H-7, PBI-Art. 1*
- [ ] **PBI-T-02** PoC: the engine inside a developer visual in Power BI Desktop and the service — size of the `.pbiviz`, load time, fonts, `adoptedStyleSheets` in the visual's sandbox, the positional mapping on three charts. `specs/poc.md`. *PBI-DD-02, PBI-REQ-012*
- [x] **PBI-T-03** `scripts/make-capabilities.ts` and `--check`. *PBI-REQ-001, PBI-REQ-002, PBI-REQ-005, H-3*
- [x] **PBI-T-04** Data view → table → spec; missing roles; truncation notice. *PBI-REQ-003, PBI-REQ-004, PBI-REQ-006, PBI-REQ-011*
- [x] **PBI-T-05** The formatting model: chart, options, appearance. *PBI-REQ-002, PBI-REQ-005*
- [x] **PBI-T-06** Theme and high contrast; rendering events; landing page. *PBI-REQ-007, PBI-REQ-009, PBI-REQ-010*
- [x] **PBI-T-07** Selection. *PBI-REQ-008*
- [x] **PBI-T-08** Localisation, keyed on the host catalog's stable ids (silverpoint OQ-H4: hosts translate); a test fails when a key of the pinned catalog has no `en` or `es` string. *PBI-REQ-013*
- [x] **PBI-T-09** The harness tests (recorded data views, keyboard), the kit, the audit. *PBI-REQ-014, H-4, H-5*
- [ ] **PBI-T-10** README with a sample `.pbix`; release `0.1.0` (`.pbiviz` attached). *Released; the sample's data, definition and walkthrough done; the `.pbix` is saved in Desktop (PBI-D6).*

## Open questions

- **PBI-OQ-1** AppSource: needs a Partner Center account. Decide after the first release.
- **PBI-OQ-2** The row ceiling to request in `dataReductionAlgorithm`, against the embed's 2 MB limit.

## Bootstrap prompt

````text
This repository will ship a Power BI custom visual that draws silverpoint charts with @silverpoint/embed. Its design is in specs/spec-pack.md, written in the silverpoint repository (~/WebstormProjects/silverpoint/changes/feature-007-bi-hosts). Read the pack, that folder's README.md, api-delta.md and repositories/README.md §3, and Microsoft's pages on capabilities.json and certified visuals.

Do PBI-T-01 only: split the pack into specs/ without changing its content, write CLAUDE.md, create the visual with `pbiviz new`, set "privileges": [] and wire eslint-plugin-powerbi-visuals and `pbiviz package --certification-audit` into CI. Show me the tree, capabilities.json and the audit's output, then stop. PBI-T-02 is a PoC I run with you in Power BI Desktop.
````

## Implementation ledger (2026-11-21)

Built test-first against silverpoint `0.10.1`'s hosts kit (`scripts/vendor.mjs --from`). Local run,
in the CI order: `npm run check`, `npm run typecheck`, `npm run lint` (eslint-plugin-powerbi-visuals,
clean), `npm test` (24 unit tests), `npm run audit` (`pbiviz package --certification-audit`: no
external requests; the `.pbiviz` built), `npm run e2e` (8 tests on the packaged visual in the harness;
the conformance kit 76/0 against the engine inside the bundle).

### Deviations — to review

- **PBI-D1 — Vitest, not Jest**: the generator scripts and tests share Node's TypeScript and the ESM
  engine without a transform step.
- **PBI-D2 — the engine is the hosts kit's module build** (`vendor/silverpoint-embed.full.mjs`),
  bundled by `pbiviz`, because `@silverpoint/embed` is not on npm yet. `Visual.engine` exposes it so
  the kit runs against the engine as packaged (PBI-REQ-014).
- **PBI-D3 — the chart is drawn `bare`**: the visual's title and frame are Power BI's, and `bare` is
  what fills the viewport exactly. A card that fits a box needs the embed to expose the core's
  `cellChartBox` (proposed upstream; H-1 keeps the arithmetic out of this repository).
- **PBI-D4 — numeric options are text boxes**: an empty box means "the chart's default", which a
  number control cannot express.
- **PBI-D5 — keyboard focus, interactions and the context menu** (`supportsKeyboardFocus`,
  `allowInteractions`, `showContextMenu`) were added on the packager's recommendation.
- **PBI-OQ-2** set at 10,000 rows (`ROW_LIMIT`), well under the embed's 2 MB limit.

### Fixes (2026-11-28)

Found while validating the ledger above; each test-first (red, then green):

- **PBI-REQ-002** — the format pane's chart-type list came from `CHARTS` in host-catalog order, so it
  was not grouped by family (only `capabilities.json` was). The generator now writes `CHARTS` in the
  picker's order (family, then title) for both. Test: `test/formatting.test.ts`.
- **PBI-REQ-008** — selection failed on a date dimension: the engine serialises a `Date` to its ISO
  string, so the chosen item never matched its row. `rowIndex` (`src/mapping.ts`) compares dates by
  that string; `select` and the context menu share it. Tests: `test/mapping.test.ts`, and an e2e
  test on the packaged visual with `Date` rows.

Run on 2026-11-28: `check`, `typecheck`, `lint` clean; 27 unit tests; the audit (no external
requests); 9 e2e tests, the conformance kit 76/0.

### Release pipeline (2026-11-28, PBI-T-10)

`release.yml` runs on a tag `vX.Y.Z` that is a commit of `main` and equals `package.json`'s version;
it runs `npm audit --audit-level=high` and every CI step, then creates the release with the `.pbiviz`.
`test/release.test.ts` keeps `pbiviz.json`'s `visual.version` at `X.Y.Z.0` and its `apiVersion` at the
installed `powerbi-visuals-api`. Dependencies: Vitest 5, `happy-dom` removed (unused), `uuid` ^11.1.1
under `sockjs` through `overrides`; `npm audit`: 0.

### PBI-T-10 (2026-11-28)

- `v0.1.0` released from `main` (`release.yml`): the `.pbiviz`, certification audit and every check.
- The sample report is defined in `samples/samples.json` (three pages: `bar-chart`, `line-chart` over
  a date dimension, `parallel-coordinates-chart`) over `samples/data/*.csv`, with the walkthrough in
  `samples/README.md`. `test/samples.test.ts` feeds each page through `plan()` with the real engine
  and checks the walkthrough names the same fields in the same order.
- **PBI-D6 — the `.pbix` is built in Power BI Desktop, not generated.** A `.pbix` (or a PBIP with
  the visual) embeds the imported `.pbiviz` package, which only Desktop serialises (Microsoft:
  RegisteredResources edits are "supported only for resources already registered by Power BI
  Desktop"). `release.yml` attaches `samples/*.pbix` once committed.
- `@silverpoint/embed` is on npm (0.11.0, 0.11.1; signed, SLSA provenance); not 0.10.1, the version
  pinned here. Moving to it is PBI-D2's follow-up.

### Open

- PBI-T-02's Desktop half (`specs/poc.md`); saving `samples/silverpoint-sample.pbix` in Power BI
  Desktop (`samples/README.md`) and attaching it to `v0.1.0`.

