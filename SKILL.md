---
name: voice-game
description: Start a new voice-built 3D game (Three.js, Meshy models, workshop side panel) or continue an existing one. Use when the user says things like "nieuwe game", "nieuw spel maken", "verder met <game>", "verder met de karts/het labyrint", "welke games hebben we", or wants to update the workshop tooling of a game.
---

# Voice games

A father and son build 3D games by talking to Claude (Dutch speech-to-text). Every game is its own folder and
git repo in `~/Documents/Coding/VoiceGames/<name>`. Each game carries its own copy of the workshop tooling
(Gemini + Meshy model pipeline, workshop side panel, base/input/models modules) and its own `CLAUDE.md` and game
memory (`GAME.md`; older games: `SPEL.md`). Opening a session in a game folder loads everything needed.

- Template for new games: `~/.claude/skills/voice-game/template/` (English names throughout).
- Shared API keys (Gemini, Meshy, ElevenLabs): `~/.config/voice-game/.env`. Never read or print it.
- Presentation clicker / Handy mic integration: `~/.claude/skills/voice-game/hammerspoon/` (machine-wide;
  `~/.hammerspoon/init.lua` does `dofile` on its `init.lua`).
- Every game serves on http://localhost:5173 (`/` = workshop, `/game` = the game); run one game at a time.

Talk to the user in Dutch, short and plain.

## Which games are there?
```bash
for d in ~/Documents/Coding/VoiceGames/*/; do echo "== $(basename "$d")"; head -3 "$d/GAME.md" 2>/dev/null || head -3 "$d/SPEL.md"; done
```
Show them as a short numbered list (name + one line about what the game is).

## Continue with a game
1. Find the folder (`~/Documents/Coding/VoiceGames/<name>`); match loosely ("de karts" → `kart-racing`).
2. Stop whatever is running on port 5173 first if it is a different game's dev server
   (`lsof -ti tcp:5173` shows the pid; check its cwd with `lsof -a -p <pid> -d cwd` before stopping it).
3. The game must be worked on in a session whose working folder is the game folder (so its `CLAUDE.md` loads).
   If the `start_session` tool is available, start one with `cwd` set to the game folder and a one-line brief
   ("Verder met de game: start de dev-server en zet de workshop klaar"). Otherwise tell the user:
   open a new session in the Claude app with that folder.

## Start a new game
1. Pick a short English folder name with the user's idea in mind (lowercase, dashes: `space-pirates`), or use the
   name they give.
2. Run (takes about a minute, mostly `npm install`):
   ```bash
   ~/.claude/skills/voice-game/new_game.sh <name>
   ```
3. Open a session in the new folder as in "Continue" step 3, with the brief "Nieuwe game: start de dev-server en
   wacht op het eerste idee". The game starts empty; the first wish describes what it becomes.

## Workshop tooling improved inside a game?
Improvements to the reusable parts (scripts/, workshop/, src/workshop.js, src/status.js, src/base.js,
src/input.js, src/models.js, vite.config.js, index.html, CLAUDE.md rules) belong in the template too, so the next
game gets them. Ask the user first, then copy only those files from the game into `template/` (never game code,
assets, GAME.md, .env). Games made from the template use the same English names; the two older games
(`kart-racing`, `labyrinth`) use the older Dutch names (`scripts/maak_model.mjs`, `SPEL.md`, ...), so port changes by
hand there. Then commit in the skill folder (`git -C ~/.claude/skills/voice-game commit -am "..."`).

## Keys missing?
If a script says a key is missing: the user puts `GEMINI_API_KEY=...`, `MESHY_API_KEY=...`,
`ELEVENLABS_API_KEY=...` in `~/.config/voice-game/.env` themselves (do not ask them to paste keys in chat).
