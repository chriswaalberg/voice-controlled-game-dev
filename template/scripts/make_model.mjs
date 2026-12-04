// From the chosen image to a 3D model in the game, fully automatic (takes a few minutes).
//
//   node scripts/make_model.mjs <name> <1|2|3>                                        the pick from the choice sheet
//   node scripts/make_model.mjs <name> --kind <figure|beast|thing> "<description>"   without a choice sheet
//   beast = four legs (animal, monster): Meshy's quadruped skeleton with animations from the animal library.
//
// Steps: Gemini also draws the back and the side → Meshy makes the 3D model → for a figure: rigging and
// animations (idle, walk, run, attack, hit, death) → optimise to public/models/<name>.glb → update
// src/models.json. That last step makes the game reload: the placeholder becomes the real model.
// Progress is shown on the workshop; afterwards the workshop shows the new model. Raw files and concepts stay in assets/<name>/.
//
// Environment: ANIMS="0:idle,30:walk" (other animations; ids from Meshy's animation library),
// HEIGHT=1.7 (height of a figure in metres, for rigging), POLY=<n> (triangles).
// ANIMS_ONLY=1: reuse the existing skeleton (assets/<name>/raw/<name>.rigging.json) and only redo the
// animations (cheap, no new model). The second argument may then be '-'.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const USAGE = 'usage: node scripts/make_model.mjs <name> <1|2|3>  or  <name> --kind <figure|beast|thing> "<description>"';
const args = process.argv.slice(2);
const kindIdx = args.indexOf('--kind');
const kindArg = kindIdx >= 0 ? args.splice(kindIdx, 2)[1] : null;
const [name, pickOrDescription] = args;
if (!name || !pickOrDescription) {
  console.error(USAGE);
  process.exit(1);
}

// Imported only after the arguments are checked, so a usage error never touches an API.
const { FRONT, geminiImage, imagePart, sheet } = await import('./lib/gemini.mjs');
const { status } = await import('./lib/status.mjs');
const { readScreen, setScreen } = await import('./lib/screen.mjs');
const { optimizeFigure, optimizeStatic } = await import('./lib/optimize.mjs');

const dir = join('assets', name);
const raw = join(dir, 'raw');
mkdirSync(raw, { recursive: true });
const concept = (view) => join(dir, `concept_${view}.png`);

const MESHY = 'https://api.meshy.ai/openapi/v1';
const KEY = process.env.MESHY_API_KEY;
if (!KEY) throw new Error('MESHY_API_KEY is missing (put it in .env or ~/.config/voice-controlled-game-dev/.env)');
const headers = { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' };

// Quadrupeds: leopard animations (fighting stance, stalking, running, pouncing, flinching, death, lying down).
const ANIMS_BEAST = '1184:idle,1204:walk,1189:run,1196:attack,1190:hit,1180:death,1188:sleep';
const ANIMS_FIGURE = '0:idle,30:walk,15:run,4:attack,178:hit,189:death';
const choiceFile = join(dir, 'choice.json');
const kindUpfront = kindArg ?? (existsSync(choiceFile) ? JSON.parse(readFileSync(choiceFile, 'utf8')).kind : null);
const ANIMS = (process.env.ANIMS ?? (kindUpfront === 'beast' ? ANIMS_BEAST : ANIMS_FIGURE))
  .split(',')
  .map((p) => p.split(':'))
  .map(([id, label]) => ({ id: Number(id), label }));

const listFile = join('src', 'models.json');
const readList = () => (existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : {});
const writeList = (list) => writeFileSync(listFile, `${JSON.stringify(list, null, 2)}\n`);

try {
  if (process.env.ANIMS_ONLY) {
    const rig = JSON.parse(readFileSync(join(raw, `${name}.rigging.json`), 'utf8'));
    const anim = await meshy('animations', { rig_task_id: rig.id, action_ids: ANIMS.map((a) => a.id) }, 'Meshy is making new animations', 10, 85);
    await download(anim.result.animation_glb_url, join(raw, `${name}_rigged.glb`));
    status(name, 'Getting it ready for the game', 92);
    const out = join('public', 'models', `${name}.glb`);
    const clips = await optimizeFigure(name, join(raw, `${name}_rigged.glb`), join(raw, `${name}_rig_only.glb`), out, ANIMS.map((a) => a.label));
    const list = readList();
    list[name] = { ...list[name], file: `/models/${name}.glb?v=${Date.now()}`, clips };
    writeList(list);
    status(name, null);
    console.log(`done: new animations for ${name}: ${clips.join(', ')}`);
    process.exit(0);
  }
  // 1. The front: from the choice sheet or freshly drawn.
  let kind = kindArg;
  let description;
  if (/^\d+$/.test(pickOrDescription)) {
    const choice = JSON.parse(readFileSync(choiceFile, 'utf8'));
    const option = choice.options[Number(pickOrDescription) - 1];
    if (!option) throw new Error(`option ${pickOrDescription} does not exist`);
    kind = choice.kind;
    description = option.description;
    copyFileSync(option.file, concept('front'));
    setScreen({ kind: 'idle', text: `${option.title} is being made...` });
  } else {
    if (!['figure', 'beast', 'thing'].includes(kind)) throw new Error('without a pick number: pass --kind figure, beast or thing');
    description = pickOrDescription;
    status(name, 'Gemini is drawing the front', 5);
    writeFileSync(concept('front'), await geminiImage([{ text: `${description}\n\n${FRONT}\n${sheet(kind)}` }], 'front'));
  }
  writeFileSync(join(dir, 'info.json'), JSON.stringify({ name, kind, description }, null, 2));

  // 2. Back and side of exactly the same subject, with the front as reference.
  status(name, 'Gemini is drawing the back and side', 10);
  const same = 'This is the same subject as in the reference image. Draw exactly this subject (same shape, proportions, colours, details and pose)';
  const [back, side] = await Promise.all([
    geminiImage([imagePart(concept('front')), { text: `${same} seen straight from behind.\n${sheet(kind)}` }], 'back'),
    geminiImage([imagePart(concept('front')), { text: `${same} seen exactly from its right side, in profile.\n${sheet(kind)}` }], 'side'),
  ]);
  writeFileSync(concept('back'), back);
  writeFileSync(concept('side'), side);

  // 3. Meshy: three images → 3D model.
  const dataUri = (view) => `data:image/png;base64,${readFileSync(concept(view)).toString('base64')}`;
  const model = await meshy(
    'multi-image-to-3d',
    {
      image_urls: ['front', 'back', 'side'].map(dataUri),
      ai_model: 'latest',
      should_remesh: true,
      topology: 'triangle',
      target_polycount: Number(process.env.POLY ?? (kind === 'thing' ? 15000 : 20000)),
      should_texture: true,
      remove_lighting: true,
      enable_pbr: true,
      texture_resolution: '2k',
      target_formats: ['glb'],
    },
    'Meshy is making the 3D model',
    20,
    kind === 'thing' ? 85 : 65,
  );
  await download(model.model_urls.glb, join(raw, `${name}.glb`));

  const out = join('public', 'models', `${name}.glb`);
  mkdirSync(join('public', 'models'), { recursive: true });
  let clips = [];

  if (kind !== 'thing') {
    // 4. Rigging and animation (beast: quadruped skeleton, its own size).
    const rigRequest = kind === 'beast'
      ? { input_task_id: model.id, animation_type: 'quadruped' }
      : { input_task_id: model.id, height_meters: Number(process.env.HEIGHT ?? 1.7) };
    const rig = await meshy('rigging', rigRequest, 'Meshy is adding a skeleton', 65, 75);
    await download(rig.result.rigged_character_glb_url, join(raw, `${name}_rig_only.glb`));
    const anim = await meshy('animations', { rig_task_id: rig.id, action_ids: ANIMS.map((a) => a.id) }, 'Meshy is making the animations', 75, 88);
    await download(anim.result.animation_glb_url, join(raw, `${name}_rigged.glb`));
    status(name, 'Getting it ready for the game', 92);
    clips = await optimizeFigure(name, join(raw, `${name}_rigged.glb`), join(raw, `${name}_rig_only.glb`), out, ANIMS.map((a) => a.label));
  } else {
    status(name, 'Getting it ready for the game', 92);
    await optimizeStatic(name, join(raw, `${name}.glb`), out);
  }

  // 5. Into the list: the game reloads and swaps the placeholder for the real model.
  const list = readList();
  list[name] = { file: `/models/${name}.glb?v=${Date.now()}`, kind, clips };
  writeList(list);
  status(name, null);
  // Show the new model on the workshop, unless something else is there by now (such as a new choice sheet).
  if (/kind["']?\s*:\s*["'](idle|model)["']/.test(readScreen().split('export const screen')[1] ?? '')) setScreen({ kind: 'model', name, text: `${name} is ready!` });
  console.log(`done: ${name} is in the game (${out}${clips.length ? `, clips: ${clips.join(', ')}` : ''})`);
} catch (e) {
  status(name, `Failed: ${e.message.slice(0, 120)}`, null);
  throw e;
}

/** Creates a Meshy task, waits until it is done and tracks progress (from..to percent). */
async function meshy(path, body, text, from, to) {
  status(name, text, from);
  const created = await fetch(`${MESHY}/${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!created.ok) throw new Error(`${path}: HTTP ${created.status} ${await created.text()}`);
  const { result: id } = await created.json();
  const t0 = Date.now();
  for (;;) {
    await new Promise((r) => setTimeout(r, 5_000));
    const res = await fetch(`${MESHY}/${path}/${id}`, { headers });
    if (!res.ok) throw new Error(`${path}/${id}: HTTP ${res.status} ${await res.text()}`);
    const task = await res.json();
    writeFileSync(join(raw, `${name}.${path}.json`), JSON.stringify(task, null, 2));
    status(name, text, Math.round(from + ((to - from) * (task.progress ?? 0)) / 100));
    if (task.status === 'SUCCEEDED') {
      console.log(`${path}: done after ${((Date.now() - t0) / 1000).toFixed(0)} s, ${task.consumed_credits ?? '?'} credits`);
      return task;
    }
    if (['FAILED', 'CANCELED'].includes(task.status)) throw new Error(`${path}: ${task.status} ${JSON.stringify(task.task_error)}`);
  }
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${file}: HTTP ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}
