// PBI-T-10: the release — the tag vX.Y.Z is package.json's version, and the visual's version in
// pbiviz.json (what Power BI compares on import) is the same X.Y.Z with a fourth part 0.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const pbiviz = JSON.parse(readFileSync('pbiviz.json', 'utf8'));

describe('release', () => {
  test('PBI-T-10 · pbiviz.json\'s visual version is package.json\'s version', () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pbiviz.visual.version).toBe(`${pkg.version}.0`);
  });

  test('PBI-T-10 · the API version packaged is the one installed', () => {
    const api = JSON.parse(readFileSync('node_modules/powerbi-visuals-api/package.json', 'utf8'));
    expect(pbiviz.apiVersion).toBe(api.version);
  });
});
