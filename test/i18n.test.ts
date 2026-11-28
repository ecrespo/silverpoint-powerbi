// PBI-REQ-013 (PBI-T-08): every key of the pinned catalog and every visual string has en and es.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { catalogKeys } from '../scripts/make-capabilities.ts';

const catalog = JSON.parse(readFileSync('vendor/host-catalog.json', 'utf8'));
const en = JSON.parse(readFileSync('stringResources/en-US/resources.resjson', 'utf8'));
const es = JSON.parse(readFileSync('stringResources/es-ES/resources.resjson', 'utf8'));
const ui = Object.keys(JSON.parse(readFileSync('locales/en.ui.json', 'utf8')));

describe('localisation', () => {
  test('every catalog key and visual string has an English and a Spanish string', () => {
    const keys = [...Object.keys(catalogKeys(catalog)), ...ui];
    expect(keys.length).toBeGreaterThan(200);
    expect(keys.filter((k) => !en[k])).toEqual([]);
    expect(keys.filter((k) => !es[k])).toEqual([]);
  });

  test('Spanish strings are translations, not copies of the English (beyond names that are the same)', () => {
    const same = Object.keys(es).filter((k) => es[k] === en[k] && !/^(role\.(x|y|u|v|id|base)|value\.(natural|horizontal|vertical|delaunay|voronoi|visible)|chart\.(radar-chart|marimekko-chart)|palette\.sepia|option\.(neutral|series))$/.test(k));
    expect(same).toEqual([]);
  });
});
