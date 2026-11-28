// PBI-T-09: unpacks the packaged visual (dist/*.pbiviz) for the static harness — its bundle, its
// stylesheet and its string resources — into harness/build/, so the tests drive what users install.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pbiviz = readdirSync(join(root, 'dist')).find((f) => f.endsWith('.pbiviz'));
if (!pbiviz) throw new Error('no dist/*.pbiviz: run `npm run package` first');
const tmp = mkdtempSync(join(tmpdir(), 'pbiviz-'));
execFileSync('unzip', ['-q', '-o', join(root, 'dist', pbiviz), '-d', tmp]);
const resource = readdirSync(join(tmp, 'resources')).find((f) => f.endsWith('.pbiviz.json'));
const visual = JSON.parse(readFileSync(join(tmp, 'resources', resource), 'utf8'));
const out = join(root, 'harness/build');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'visual.js'), visual.content.js);
writeFileSync(join(out, 'visual.css'), visual.content.css);
writeFileSync(join(out, 'strings.js'), `window.__strings = ${JSON.stringify(visual.stringResources)};\nwindow.__guid = ${JSON.stringify(visual.visual.guid)};\n`);
rmSync(tmp, { recursive: true, force: true });
console.log(`harness/build/: ${pbiviz} (${(visual.content.js.length / 1024).toFixed(0)} KB of script)`);
