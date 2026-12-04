// Three Gemini concept images side by side on the choice sheet.
//
//   node scripts/choice.mjs <name> <figure|beast|thing> "<question>" "<title 1>: <description 1>" "<title 2>: ..." "<title 3>: ..."
//
// figure = something with arms and legs that will be animated (human, robot, knight); beast = four legs (animal,
// monster); thing = everything else (vehicle, building, object, monster without a body plan). All three images are
// made at the same time (~20-40 s).
// Writes public/choices/<name>_<n>_<time>.png, assets/<name>/choice.json and puts the choice sheet on the workshop.
// Then: node scripts/make_model.mjs <name> <1|2|3>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const USAGE = 'usage: node scripts/choice.mjs <name> <figure|beast|thing> "<question>" "<title>: <description>" (2 or 3 times)';
const [name, kind, question, ...options] = process.argv.slice(2);
if (!name || !['figure', 'beast', 'thing'].includes(kind) || !question || options.length < 2) {
  console.error(USAGE);
  process.exit(1);
}
if (!/^[a-z0-9_]+$/.test(name)) {
  console.error('name: only lowercase letters, digits and _');
  process.exit(1);
}

// Imported only after the arguments are checked, so a usage error never touches an API.
const { FRONT, geminiImage, sheet } = await import('./lib/gemini.mjs');
const { status } = await import('./lib/status.mjs');
const { setScreen } = await import('./lib/screen.mjs');

const dir = join('assets', name);
mkdirSync(dir, { recursive: true });
mkdirSync('public/choices', { recursive: true });

const t = Date.now();
status(name, `Gemini is drawing ${options.length} ideas`, 10);
setScreen({ kind: 'choice', question, options: [] });

const result = await Promise.all(
  options.map(async (option, i) => {
    const [title, ...rest] = option.split(':');
    const description = rest.join(':').trim() || title.trim();
    const png = await geminiImage([{ text: `${description}\n\n${FRONT}\n${sheet(kind)}` }], `option ${i + 1}`);
    const file = `public/choices/${name}_${i + 1}_${t}.png`;
    writeFileSync(file, png);
    return { title: title.trim(), description, file, image: file.replace(/^public/, '') };
  }),
);

writeFileSync(join(dir, 'choice.json'), JSON.stringify({ name, kind, question, options: result }, null, 2));
setScreen({ kind: 'choice', question, options: result.map(({ title, image }) => ({ title, image })) });
status(name, null);
console.log(`choice sheet ready: ${result.map((o, i) => `${i + 1}. ${o.title}`).join(', ')}`);
