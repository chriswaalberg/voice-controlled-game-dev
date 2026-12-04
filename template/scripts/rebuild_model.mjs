// Rebuilds public/models/<name>.glb from the saved Meshy files (assets/<name>/raw), without paying Meshy again.
// Handy after a change to assets/<name>/rigid.json or to scripts/lib/optimize.mjs. Figures (and beasts) only.
//
//   node scripts/rebuild_model.mjs <name>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const name = process.argv[2];
if (!name) {
  console.error('usage: node scripts/rebuild_model.mjs <name>');
  process.exit(1);
}
const { optimizeFigure } = await import('./lib/optimize.mjs');
const raw = join('assets', name, 'raw');
const listFile = join('src', 'models.json');
const list = JSON.parse(readFileSync(listFile, 'utf8'));
if (!list[name]) throw new Error(`${name} is not in src/models.json`);
const out = join('public', 'models', `${name}.glb`);
const clips = await optimizeFigure(name, join(raw, `${name}_rigged.glb`), join(raw, `${name}_rig_only.glb`), out, list[name].clips);
list[name] = { ...list[name], file: `/models/${name}.glb?v=${Date.now()}`, clips };
writeFileSync(listFile, `${JSON.stringify(list, null, 2)}\n`);
console.log(`done: ${name} rebuilt (${clips.join(', ')})`);
