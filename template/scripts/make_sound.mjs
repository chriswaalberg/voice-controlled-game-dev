// Real sound effects via ElevenLabs (Sound Effects). Reads scripts/sounds.json, writes public/sounds/<name>.mp3
// and logs every call (prompt, credits) in assets/sounds/log.jsonl.
//   node scripts/make_sound.mjs              all sounds that do not exist yet
//   node scripts/make_sound.mjs owl alarm    only these (also when they already exist: made again)
// Key: ELEVENLABS_API_KEY from the environment (or .env, or ~/.config/voice-controlled-game-dev/.env).
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import './lib/env.mjs';

const spec = JSON.parse(readFileSync('scripts/sounds.json', 'utf8'));
const requested = process.argv.slice(2);
const names = requested.length ? requested : Object.keys(spec.sounds).filter((n) => !existsSync(join('public', 'sounds', `${n}.mp3`)));
if (!names.length) {
  console.log('nothing to make: every sound in scripts/sounds.json already exists');
  process.exit(0);
}
const key = process.env.ELEVENLABS_API_KEY;
if (!key) throw new Error('ELEVENLABS_API_KEY is missing');
mkdirSync(join('public', 'sounds'), { recursive: true });
mkdirSync(join('assets', 'sounds'), { recursive: true });

for (const name of names) {
  const s = spec.sounds[name];
  if (!s) throw new Error(`unknown sound: ${name}`);
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: s.text, duration_seconds: s.s, prompt_influence: spec.promptInfluence, model_id: spec.model, loop: !!s.loop }),
  });
  if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
  writeFileSync(join('public', 'sounds', `${name}.mp3`), Buffer.from(await res.arrayBuffer()));
  const cost = res.headers.get('character-cost');
  appendFileSync(join('assets', 'sounds', 'log.jsonl'), `${JSON.stringify({ at: new Date().toISOString(), name, model: spec.model, s: s.s, text: s.text, cost })}\n`);
  console.log(`${name}: ${s.s} s${cost ? `, ${cost} credits` : ''}`);
}
