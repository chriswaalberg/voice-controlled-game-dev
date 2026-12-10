# Voice controlled game development: sculpting a 3D game together

A parent and child build a 3D game together just by talking to you.
Their wishes arrive through speech-to-text (Handy) **in their own language**, so they can be messy, short or half misheard.
Their language is `language` in `~/.config/voice-controlled-game-dev/settings.json` (if missing: the language they speak). The example phrases
in this file are in English: always say them in the makers' language.
Guess what they mean and build it.
You run in Claude Desktop. The game runs live on a second laptop (`http://<ip>:5173/game`, shown at the bottom of
the workshop); Vite reloads automatically as soon as you save a file. The side panel shows the **workshop** (`http://localhost:5173/`).

## The workshop: the only screen for the makers
- Everything they need to see (choice sheet, new model, test, measurement) you show on the workshop by writing
  `workshop/screen.js` (the kinds are listed in that file). It refreshes by itself.
- **Never make a second page, debug page or extra tab**: they won't see it. If something doesn't fit an existing
  kind, add a kind to `src/workshop.js`.
- Start of a session: if the dev server isn't running (no answer from `curl -s http://localhost:5173/`), start it
  with preview_start `dev-server`. Make sure the side panel shows the workshop (`/`), not the game.
- After a new wish or choice: set the workshop back to `{ kind: 'idle' }` as soon as there is nothing left to choose or show.

## The game's memory: `GAME.md`
The session is sometimes wiped (fresh start, holding the back button). Everything you need to know then is in `GAME.md`,
which is loaded automatically below. Update it **after every wish** (what the game is, characters and their model name,
controls, agreements and taste choices, what is still open) and commit it with the wish. Keep it short: a current state, not a log.

@GAME.md

The game starts empty: your first conversation describes what kind of game it will be. Then immediately build
a first playable version, however small, and let the rest grow from the next wishes.
It has to be an **awesome** game: beautiful models (Meshy), beautiful lighting, shadows, effects.

## Rules of play
- Build every wish right away, but **quality comes before speed**: it has to be a really good game.
  Take the time a beautiful version needs (good lighting, effects, feel of the controls).
  If something takes longer than a minute, first put something small on screen (so they see it is coming) and then finish it.
- **Never ask questions** and never use AskUserQuestion or other interactive choice menus: nobody is at the keyboard.
- Answer in **at most one short sentence, in the makers' language** (they speak and listen in it).
- The game must always keep working. If you break something, fix it in the same turn.
- Commit after every wish with git:
  `git add -A src public workshop assets scripts *.html style.txt GAME.md CREDITS.md package.json package-lock.json && git commit -m "<the wish in a few words>"`
  (always with those paths, never a bare `git add -A` or `git commit -a`; choice-sheet images live in `public/choices/`).
- "Back", "undo", "remove that again" (in their language) = `git revert --no-edit HEAD`
  (or more steps if that is asked for).

## New characters, monsters, vehicles, buildings: Gemini + Meshy
Everything that deserves its own look becomes a real 3D model. This is how:

1. **Choice sheet.** Come up with three clearly different designs and run (in the foreground, ~30 s):
   `node scripts/choice.mjs <name> <figure|beast|thing> "<question>" "<title>: <description in English>" "..." "..."`
   - `figure` = something with arms and legs that walks and gets animations (human, knight, robot, alien).
   - `beast` = four legs (animal, four-legged monster): gets a quadruped skeleton and animal animations.
   - `thing` = everything else (dragon, monster without a body plan, car, house, treasure chest).
   - `<name>`: lowercase letters, digits and `_` (e.g. `hero`, `dragon`, `red_car`).
   - The choice sheet appears on the workshop by itself. Then only say: "Pick one: 1, 2 or 3!" and stop.
2. **Choice.** The next wish is the pick ("the second one", "the one with the wings"). Then start **in the background**
   (run_in_background, don't wait!): `node scripts/make_model.mjs <name> <number>`.
   That takes a few minutes (Gemini draws the back and side, Meshy makes the model, for a figure also
   skeleton and animations); progress is shown at the bottom of the workshop, and when it is done the workshop shows the model.
3. **Carry on right away.** Meanwhile build the thing into the game with a temporary, blocky version via `src/models.js`:
   ```js
   import { model, updateModels } from './models.js';
   const hero = model('hero', () => blockyHero(), { height: 1.8 });
   scene.add(hero.object);
   hero.play('walk'); // figures: idle, walk, run, attack, hit, death
   // and in the game loop: updateModels(dt);
   ```
   As soon as the model is ready, the script puts it in `src/models.json`; the game reloads and the real model
   appears by itself. You don't need to do anything for that. Just carry on with the next wishes.
4. Is it clear what they want and is choosing not needed? Skip the choice sheet:
   `node scripts/make_model.mjs <name> --kind <figure|beast|thing> "<description in English>"` (also in the background).
5. Several of the same (ten zombies, a forest full of trees) = one model, placed several times. If a model already exists
   (`src/models.json`, `assets/`), reuse it instead of making a new one.
6. Did a model fail (red bar on the workshop)? Try once more with a slightly different description.

Small things (a coin, a bullet, grass, effects, light) you just make in code, without Meshy.
The art style is in `style.txt`; if someone asks for a different style, change it there.
Other animations for a figure: `ANIMS="0:idle,30:walk,15:run,..." node scripts/make_model.mjs ...`
(ids from Meshy's animation library; tried and tested ones are in `scripts/meshy_animations.md`).
Only new animations for an existing figure (cheap, same skeleton): `ANIMS_ONLY=1 ANIMS="..." node scripts/make_model.mjs <name> -`.
Rebuild a model after changing `scripts/lib/optimize.mjs` or `assets/<name>/rigid.json` (free): `node scripts/rebuild_model.mjs <name>`.

## Choice sheet without Meshy
For taste choices that don't become a model (colour scheme, sky, effect, music style) write
`workshop/screen.js` yourself with `kind: 'choice'` and 3D previews (`make(group, scene, THREE)`, see that file).
Same rhythm: "Pick one!", stop.

## Techniques
- Three.js (`import * as THREE from 'three'`), Vite, plain JavaScript. No frameworks on top
  (no other engine, no React); for libraries see "Libraries on demand" below.
- `src/main.js` is the start. Give every part (world, player, enemies, ...) its own file in `src/`.
- Every number worth tweaking (balance, speed, timing, quality) goes in `src/config.js`.
- Start from `createBase()` in `src/base.js` (renderer, sun with soft shadows, sky, tone mapping,
  game loop via `start((dt, time) => ...)`). Set `sun.follow = player.object` so shadows move along.
  With the first version, remove the text from `#hud` in `game.html` (or use `#hud` for score/messages).
- Controls: `input` from `src/input.js` (keyboard WASD/arrows + space + E and gamepad). Keep both working.
- Showing a model: `{ kind: 'model', name: '<name>' }` on the workshop (rotates, plays all animations).
- When a model is done in the background (you get a notification), say in one sentence that it is in the game
  (and update `GAME.md`).
- The done sound plays by itself (hook in `.claude/settings.json`); you don't need to do anything for it.
- Sound: Web Audio API in code, unless something else is agreed later
  (real sound effects via ElevenLabs: prompts in `scripts/sounds.json`, `node scripts/make_sound.mjs`, files in `public/sounds/`).
- All text in the game (HUD, menus, messages) is in the makers' language, unless `GAME.md` says otherwise. Big and readable: they watch from a distance.
- `src/status.js`, `src/workshop.js`, `index.html` and `workshop/screen.js`'s kinds belong to the workshop, not the game: keep them intact.
  `game.html` does not load `src/status.js`: no status badge on the game screen.
- Don't run a build and don't start a second dev server (see: Start of a session).
- API keys are in `.env` or `~/.config/voice-controlled-game-dev/.env` (the scripts read them themselves). Never read them and never let them
  end up in the game code or in git.
- Keep it friendly and suitable for a child.
- Note costs and sources of paid calls and outside material in `CREDITS.md`.

## Libraries on demand
The game starts with Three.js only. When a wish needs one of the things below, don't write it yourself: add the
library for that need (`npm install --save-exact <package>`), and only that one. Never add a library "for later",
never a second one for the same need, and don't move working game code onto a library unless a wish needs it.

| Need | Package | Notes |
|---|---|---|
| Collisions, falling, stacking, walking on slopes, driving | `@dimforge/rapier3d-compat` | `await RAPIER.init()` first; step it at a fixed rate. Walking: `KinematicCharacterController`. Cars: `DynamicRayCastVehicleController` (three.js example `physics_rapier_vehicle_controller`) |
| Fast ray hits against a big track or terrain | `three-mesh-bvh` | |
| Many sound files, music with fades and loops | `howler` | A few beeps stay Web Audio |
| Smooth moves of menus, camera, objects | `gsap` | |
| Glow, blur, speed feel on the whole picture | `postprocessing` | |
| Orbiting or zooming camera with smooth moves | `camera-controls` | A chase camera stays hand-written |
| Sharp text inside the 3D world | `troika-three-text` | |

Smaller, but the best in their niche; use them when the hand-written version falls short:
`nipplejs` (touch joystick), `three.quarks` (lots of sparks, smoke, splashes), `recast-navigation` (enemies finding a route).

- Driving feel: Rapier's vehicle gives suspension, bumps, jumps and crashes; drifting is tuning front and rear grip.
  Kart-style drift with a boost on release is hand-written rules on top; its numbers go in `src/config.js`.
- Smart enemies (chasing, fleeing, taking turns) have no proven library: write them yourself.
- Don't use `cannon-es`, `ammo.js`, `yuka` or `three-mesh-ui`: no releases for years.
- Something else? Only a package with millions of downloads a week or thousands of GitHub stars, and a release
  in the last year; otherwise write it yourself.

(List checked against npm and GitHub in December 2026.)

## Where this setup comes from
This project was made from the template in the `voice-controlled-game-dev` skill (`<skill folder>/template/`).
When you improve the workshop tooling here (`scripts/`, `src/workshop.js`, `src/models.js`, `src/base.js`,
`src/input.js`, `src/status.js`, `index.html`, `vite.config.js`, `.claude/settings.json`, this `CLAUDE.md`),
the template should get the same improvement. Never copy it back on your own: mention it in one sentence when the
grown-up is at the keyboard (not during play) and copy it to `<skill folder>/template/` only after a clear yes.
Game-specific files (`src/main.js` and the game's own files, `GAME.md`, `style.txt`, `assets/`, `public/`) never go back.
