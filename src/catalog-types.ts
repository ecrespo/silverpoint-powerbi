// The parts of the host catalog the visual reads (silverpoint Data Model §2.39), plus the role table.
export interface CatalogRole {
  readonly id: string;
  readonly prop: string | null;
  readonly label: string;
  readonly kind: string;
  readonly dataType: string;
  readonly required: boolean;
  readonly multiple: boolean;
}
export interface CatalogOption {
  readonly name: string;
  readonly label: string;
  readonly doc: string;
  readonly kind: string;
  readonly values?: readonly string[];
  readonly default?: boolean | number | string;
}
export interface CatalogChart {
  readonly slug: string;
  readonly title: string;
  readonly family: string;
  /** The capabilities object holding this chart's options. */
  readonly object: string;
  readonly roles: readonly CatalogRole[];
  readonly options: readonly CatalogOption[];
  /** Role ids fed by the Categories well, in position order. */
  readonly categories: readonly string[];
  /** Role ids fed by the Values well, in position order. */
  readonly values: readonly string[];
}
