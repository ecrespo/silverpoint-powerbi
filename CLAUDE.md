# silverpoint-powerbi — context for agents

Read [`specs/constitution.md`](specs/constitution.md) before proposing or writing code. It inherits
H-1..H-8 from silverpoint (`changes/feature-007-bi-hosts/repositories/README.md` §3: one engine, a
pinned line, generated manifests, conformance, nothing lost on the way in, the host's rules, specs as
the source, shown not inferred) and adds:

- **PBI-Art. 1 — Certifiable from the first commit.** `capabilities.json` SHALL declare `"privileges": []`. THE VISUAL SHALL pass `pbiviz package --certification-audit` and `eslint-plugin-powerbi-visuals` in CI, whether or not certification is requested.
- **PBI-Art. 2 — The report's query is the data.** THE VISUAL SHALL bind what the data view holds and SHALL tell the user when the data view was truncated by the host's data reduction.

Draws with: `@silverpoint/embed` (client and `/hosts`), bundled by `pbiviz`.

Stack: TypeScript; `powerbi-visuals-tools` (latest) and the latest visuals API; the formatting-model utilities; Jest; Playwright against a static harness that feeds recorded data views.

Specs: `specs/prd.md` (PBI-REQ-001..PBI-REQ-014), `specs/technical-design.md`, `specs/tasks.md`.
`specs/spec-pack.md` is the pack as written in silverpoint's `changes/feature-007-bi-hosts/repositories/`;
the four files are its split, unchanged.

## Status

Implemented 2026-11-21: PBI-T-01, -03..-09 (ledger and deviations in `specs/tasks.md`, measurements
in `specs/poc.md`). Fixed test-first on 2026-11-28: the format pane's chart list grouped by family
(PBI-REQ-002) and selection on date dimensions (PBI-REQ-008). `v0.1.0` released 2026-11-28. Open:
PBI-T-02 in Power BI Desktop and the service; saving the sample report as `samples/silverpoint-sample.pbix`
(PBI-D6: only Desktop writes the embedded visual), both need Power BI Desktop and the user.

Commands, in CI order: `npm run check`, `npm run typecheck`, `npm run lint`, `npm test` (Vitest, see
PBI-D1), `npm run audit` (packages `dist/*.pbiviz`), `npm run e2e` (unpacks that `.pbiviz` into
`harness/build/` and runs Playwright: run `audit` first after any change to `src/`, or e2e tests
the old bundle). Needs `unzip` and `npx playwright install chromium`.

Release: work on `develop`, merge into `main`, tag `vX.Y.Z` on `main`; `release.yml` attaches the
`.pbiviz` (README § Releasing). `package.json` `X.Y.Z` and `pbiviz.json` `X.Y.Z.0` move together.

Code map: `src/draw.ts` (host-free plan of one update, unit-tested with the real engine),
`src/mapping.ts` (data view → rows, positional role assignment, `rowIndex`), `src/state.ts` and
`src/formatting.ts` (format pane), `src/visual.ts` (the host glue, covered only by e2e).

- `samples/samples.json` is the sample report's definition; `samples/README.md` must name the same
  fields in the same order (`test/samples.test.ts`). Never hand-write a `.pbix` or a PBIP's
  `resourcePackages`.
- `vendor/` is written only by `scripts/vendor.mjs`; `capabilities.json`, `src/roles.generated.ts`
  and `stringResources/` only by `scripts/make-capabilities.ts`. Spanish strings: `locales/es.json`.

## Working rules

- Test-first; every task and test cites the PBI-REQ it implements or verifies (H-7, H-8).
- Every list of charts, roles, options and appearance values is generated from the pinned
  `host-catalog.json`, with a `--check` CI runs (H-3). Nothing in those lists is typed by hand.
- The engine is one pinned version of one silverpoint line, verified against `integrity.json` (H-2);
  the hosts kit is the zip attached to each silverpoint GitHub release.
- Specs and code are written in English.
- The engine serialises `Date` values to ISO strings in specs and in the items it hands back; compare
  through `rowIndex`, never with `===` on raw data-view values.
- `.gitignore` keeps out `node_modules/`, `dist/`, `.tmp/`, `harness/build/`, Playwright output and
  `.idea/`; `vendor/`, `capabilities.json`, `src/roles.generated.ts` and `stringResources/` are
  committed (CI checks them).
- `npm audit` is kept at 0. `package.json` `overrides` pins `uuid` ^11.1.1 under `sockjs`
  (`powerbi-visuals-tools` → `webpack-dev-server` 5 → `sockjs` asks for uuid 8, GHSA-w5hq-g745-h8pq);
  drop it once `powerbi-visuals-tools` ships a fixed dev server. Never take `npm audit fix --force`'s
  downgrade of `powerbi-visuals-tools`.
