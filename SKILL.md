---
name: voice-controlled-game-dev
description: Voice controlled game development - build 3D games (Three.js, Meshy models, workshop side panel) just by talking to Claude, in any language. Use to set it up on a Mac for the first time, start a new game or continue an existing one. Triggers, in whatever language the user speaks - "new game" / "nieuwe game", "continue with <game>" / "verder met <game>", "which games do we have" / "welke games hebben we", "first time setup" / "eerste keer instellen", "does everything work?", or updating the workshop tooling of a game.
---

# Voice controlled game development

A parent and child (or anyone) build 3D games by talking to Claude (speech-to-text in their own language via Handy, a presentation
clicker as microphone button). This Mac runs Claude Desktop with the conversation and the **workshop**
(choice sheets, new models, progress); a **second laptop** (any computer with a browser, nothing installed) only shows the game, full screen, and updates live while
Claude builds. Every game is its own folder and git repo in `<gamesFolder>/<name>`, with its own copy
of the workshop tooling (Gemini + Meshy model pipeline, ElevenLabs sounds, workshop side panel) and its own `CLAUDE.md`
and game memory (`GAME.md`; older games: `SPEL.md`). Opening a session in a game folder loads everything needed.

- This skill: `<skill>` below means this skill's own folder (the base directory given when it loads; it can live in
  any Claude skills folder). The first time setup writes that real path into the clicker config.
- Template for new games: `template/` (English names throughout). Its `README.md` is the guide for people.
- Shared API keys (Gemini, Meshy, ElevenLabs): `~/.config/voice-controlled-game-dev/.env`. Never read or print it.
- Clicker / Handy integration: `hammerspoon/` (machine-wide; `~/.hammerspoon/init.lua` does `dofile` on its `init.lua`).
- Settings, chosen by the user (not secret): `~/.config/voice-controlled-game-dev/settings.json`,
  e.g. `{ "language": "en", "gamesFolder": "~/Documents/VoiceControlledGameDev" }`.
  `language` is the makers' language: Handy listens in it; Claude and the game text use it.
  `gamesFolder` is where the games live; below, `<gamesFolder>` means that path.
- Every game serves on http://localhost:5173 (`/` = workshop, `/game` = the game); run one game at a time.

Talk to the user in their language (`language` in the settings; if missing, the language they write in), short and plain.
The example phrases below are in English: say them in that language.

## First time on this Mac (or "does everything work?")
Do this before a first new game too, if `~/.config/voice-controlled-game-dev/.env` doesn't exist yet.

1. Explain in three sentences how it works: you talk (clicker + Handy), Claude builds, the game runs live on a
   **second laptop** next to you (any computer with a browser on the same Wi-Fi, nothing to install); paid accounts at Gemini, Meshy and ElevenLabs
   make the models and sounds.
2. Settings: if `~/.config/voice-controlled-game-dev/settings.json` is missing, ask which language the makers speak and where their games
   should go (suggest `~/Documents/VoiceControlledGameDev`), then write both (language as a two-letter code).
   From then on, speak that language.
3. Run `<skill>/check_setup.sh`. It only says OK / MISSING (never key values).
4. Go through what is missing **one step at a time**, in the order of `template/README.md` (step 0 keys, 1 Hammerspoon,
   2 Handy, 3 second laptop), and run the check again after each step. Do what you can yourself (`brew install ...`,
   adding the `dofile` line to `~/.hammerspoon/init.lua`); the user does what needs their hands (accounts, payment,
   System Settings rights, Handy's settings).
5. Keys: if the file doesn't exist, create it with empty lines (`GEMINI_API_KEY=` etc., `chmod 600`) and open it
   for the user with `open -e`. They make the keys via the links in README step 0 and paste them in themselves.
   **Never ask for a key in the chat and never read the file.**
6. Second laptop: give them the address from README step 3 (and the Terminal line if it is a Mac) with the real IP (this Mac's Wi-Fi IP:
   `ipconfig getifaddr en0`). Only once a game's dev server runs does that address answer.
7. All OK: "Done! Say 'new game' and tell me what you want to make."

## Which games are there?
```bash
for d in "$(source <skill>/lib/settings.sh && setting gamesFolder)"/*/; do echo "== $(basename "$d")"; head -3 "$d/GAME.md" 2>/dev/null || head -3 "$d/SPEL.md"; done
```
Show them as a short numbered list (name + one line about what the game is).

## Continue with a game
1. Find the folder (`<gamesFolder>/<name>`); match loosely ("de karts" → `kart-racing`).
2. Stop whatever is running on port 5173 first if it is a different game's dev server
   (`lsof -ti tcp:5173` shows the pid; check its cwd with `lsof -a -p <pid> -d cwd` before stopping it).
3. The game must be worked on in a session whose working folder is the game folder (so its `CLAUDE.md` loads).
   If the `start_session` tool is available, start one with `cwd` set to the game folder and a one-line brief
   ("Continue with the game: start the dev server and set up the workshop", in the makers' language). Otherwise tell the user:
   open a new session in the Claude app with that folder.

## Start a new game
1. Pick a short English folder name with the user's idea in mind (lowercase, dashes: `space-pirates`), or use the
   name they give.
2. Run (takes about a minute, mostly `npm install`):
   ```bash
   <skill>/new_game.sh <name>
   ```
   If it says keys are missing, do "First time" first.
3. Open a session in the new folder as in "Continue" step 3, with the brief "New game: start the dev server and
   wait for the first idea" (in the makers' language). The game starts empty; the first wish describes what it becomes.

## Workshop tooling improved inside a game?
Improvements to the reusable parts (scripts/, workshop/, src/workshop.js, src/status.js, src/base.js,
src/input.js, src/models.js, vite.config.js, index.html, CLAUDE.md rules, scripts/meshy_animations.md) belong in the
template too, so the next game gets them. Ask the user first, then copy only those files from the game into
`template/` (never game code, assets, GAME.md, .env). Games made from the template use the same English names; older
games (`kart-racing`, `labyrinth`, if present) use Dutch names (`scripts/maak_model.mjs`, `SPEL.md`, ...), so port
changes by hand there. Then commit in the skill folder (`git -C <skill> commit -am "..."`).

## Keys missing?
If a script says a key is missing: see "First time" step 5. The user fills in `GEMINI_API_KEY=...`,
`MESHY_API_KEY=...`, `ELEVENLABS_API_KEY=...` in `~/.config/voice-controlled-game-dev/.env` themselves.

## Sharing this skill
Someone else gets the whole folder (`README.md` at the top says how to install it). Never share `.env` or games.
