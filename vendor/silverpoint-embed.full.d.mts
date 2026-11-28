// Types for the vendored module build of @silverpoint/embed (the members the visual uses).
export interface SpecError { readonly kind: string }
export type SpecResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: SpecError };
export interface ActiveItem { readonly datum: Readonly<Record<string, unknown>>; readonly seriesKey: string; readonly index: number }
export interface ChartMount { readonly element: HTMLElement; update(spec: object, options?: { appearance?: object }): void; destroy(): void }
export declare const version: string;
export declare function specFromTable(binding: object): SpecResult<Record<string, unknown> & { chart: string }>;
export declare function specErrorMessage(error: SpecError): string;
export declare function hostAppearance(host: { background?: string; foreground?: string; highContrast?: boolean }): { ground: string; substrate: string; mode: 'ink' | 'precision' };
export declare function mount(target: Element, spec: object, options?: { appearance?: object; onSelect?: (item: ActiveItem) => void; onActiveChange?: (item: ActiveItem | null) => void; locale?: string }): ChartMount;
export declare function renderToSVG(spec: object): SpecResult<{ svg: string }>;
export declare function conformance(render: (spec: object) => string, hash?: undefined, cases?: object): Promise<{ passed: number; failed: { name: string }[] }>;
