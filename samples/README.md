# The sample report (PBI-T-10)

`silverpoint-sample.pbix` is a three-page report over the CSV files in [`data/`](data/), one page per
chart: a bar chart, a line chart over dates and a parallel-coordinates chart. It is what PBI-T-02
measures (three charts, the positional mapping) and what a new author opens first.

[`samples.json`](samples.json) is the report's definition: per page the chart, the file, and the
fields of each well in order. `test/samples.test.ts` feeds every page to the visual as Power BI would
and fails when a page does not draw or when this walkthrough names other fields than `samples.json`.

## Building the `.pbix`

A `.pbix` embeds the imported visual's package, which only Power BI Desktop writes, so the file is
built once by hand (Windows, Power BI Desktop, any 2025 or later release):

1. *Home → Get data → Text/CSV*: load the three files of `data/`. In the preview, check that `Day`
   (in `daily-visits.csv`) is typed **Date** and every other column but `Region` and `Model` is a
   whole number; *Load*.
2. *Visualizations → … → Import a visual from a file*: the `.pbiviz` of the
   [release](https://github.com/ecrespo/silverpoint-powerbi/releases/latest).
3. Build one page per section below: add the silverpoint visual, then drop the fields on the wells
   **in the order given** (the *Chart* card of the format pane lists which position feeds which
   role). Power BI sums the measures: keep the default *Sum*.
4. *File → Save as*: `samples/silverpoint-sample.pbix`.
5. Open it again, check the three pages draw, and commit it. A release tag attaches it next to the
   `.pbiviz`; for a release already published:
   `gh release upload v0.1.0 samples/silverpoint-sample.pbix`.

### Sales by region

- Chart type: *Bars · Bar chart* (`bar-chart`); file `sales-by-region.csv`.
- **Categories:** `Region`
- **Values:** `Sales`, `Target`
- Format: *View → Title* `Sales against target, by region`.
- Then: click a bar to select its row, click the background to clear it; focus the chart and read
  it with the arrow keys.

### Daily visits

- Chart type: *Lines · Line chart* (`line-chart`); file `daily-visits.csv`.
- **Categories:** `Day`
- **Values:** `Visits`, `Baseline`
- On `Day` in the *Categories* well, choose **Day** instead of *Date Hierarchy*, so the chart gets one
  date per row rather than Year/Quarter/Month/Day.
- Format: *View → Title* `Visits per day, February 2026`; *Chart options: Line chart → Curve* `Monotone`.
- Then: choose a day with the keyboard and press Enter — the selection works on a date dimension.

### Car models

- Chart type: *Hierarchies dimensions · Parallel coordinates chart* (`parallel-coordinates-chart`);
  file `cars.csv`.
- **Categories:** `Model`
- **Values:** `Mass`, `Price`, `Power`, `Range`
- Format: *View → Title* `Eight car models on four measures`.
- Then: *Values 1+ → Dimensions* — every measure after the first position is one more axis.

The data is made up for the sample.
