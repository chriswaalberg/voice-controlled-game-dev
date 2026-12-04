# Voice controlled game development: what you need to do yourself

About 30 minutes, once, on the Mac you talk to. The second laptop installs nothing. After that, no keyboard ever again: just talking and the clicker.
Easiest: open Claude Desktop (Code tab) and say "first time setup" (any language). Claude checks what is there and walks you
through the rest, one step at a time.

## What it looks like
- **This Mac** (the one you talk to): Claude Desktop, with the conversation on the left and the **workshop** in the side panel on the right
  (`http://localhost:5173/`). Everything you need to see shows up on the workshop: choice sheets, new models,
  Gemini/Meshy progress and the latest wishes. There is never a second page.
- **The second laptop** (any computer with a browser, preferably connected to a big screen): only the game, full screen, updating live while Claude builds. Its address
  (`http://<ip>:5173/game`) is always at the bottom of the workshop.

## What you need
- A Mac that runs Claude Desktop (the clicker setup only works on a Mac), and a second laptop with a browser, on the same Wi-Fi.
- Claude Desktop with Claude Code (https://claude.ai/download), Homebrew (https://brew.sh), Node 20.19 or newer
  (`brew install node`).
- A presentation clicker (any one that sends PageDown/PageUp) and the free app Handy (https://handy.computer).
- Optional: a gamepad for the second laptop.
- Paid accounts for the AI services (step 0). Run `check_setup.sh` in the skill folder
  to see what is still missing.

## 0. API keys (once)

All three are paid; every call is noted in the game's `CREDITS.md`.

| Service | Makes | Where to get the key | Note |
|---|---|---|---|
| Gemini | the design pictures (choice sheets) | https://aistudio.google.com/apikey | turn on billing for the project: the image model isn't free |
| Meshy | the 3D models and animations | https://www.meshy.ai/developers/keys | the API uses credits from a paid plan |
| ElevenLabs | sound effects | https://elevenlabs.io/app/settings/api-keys | the key only needs the right **Sound Effects** |

Put the keys in `~/.config/voice-controlled-game-dev/.env` (shared by every game; a game's own `.env` wins if it
has one). Claude can make the empty file and open it for you; paste the keys yourself, never in the chat:

```
GEMINI_API_KEY=...
MESHY_API_KEY=...
ELEVENLABS_API_KEY=...
```

## 1. Hammerspoon (the clicker)

```bash
brew install --cask hammerspoon
```

- Open Hammerspoon and give it **Accessibility** rights (System Settings → Privacy & Security → Accessibility).
- Menu bar icon → **Open Config**, put this line in `~/.hammerspoon/init.lua` (during setup Claude does this for you, with the real path):
  ```lua
  dofile("<skill folder>/hammerspoon/init.lua")
  ```
- Menu bar icon → **Reload Config**. You'll see "🎮 Game dev mode on".

The clicker works for whichever game is open in Claude Desktop: nothing to change per game.

The menu bar now has one switch: **🎮** = game dev mode, **💬** = normal. One click switches everything:
the clicker on/off, Handy (shortcut Option+Space with Auto Submit ↔ your own shortcut without Auto Submit),
and this Mac stays awake while 🎮 is on. The mode is remembered after a restart.

| Button | Does |
|---|---|
| Forward (1st press) | Claude to the front, click in the input field, Handy listens |
| Forward (2nd press) | Handy stops, pastes and sends |
| Back, short | while listening: throw the recording away (Claude keeps working); otherwise: stop Claude |
| Back, hold 2 s | fresh start (`/clear` + Enter); Claude remembers the game itself through `GAME.md` |

In normal mode (💬) PageDown/PageUp simply do what they always do.

## 2. Handy

- **Transcribe** shortcut: **Option + Space** (Hammerspoon can't press `fn`).
- **Auto Submit**: on, with **Enter**.
- **Language**: set by the 🎮 switch, from `language` in `~/.config/voice-controlled-game-dev/settings.json` (a code like `en`, `de` or `fr`).
- You don't have to do this by hand: the 🎮/💬 switch changes Handy (Handy restarts briefly).
  Your own settings are saved when switching to 🎮 and restored with 💬.

## 3. The second laptop

Nothing to install. Any computer with a browser on the same Wi-Fi will do; a big screen on it makes it more fun.

- Open the address from the bottom of the workshop (`http://<ip>:5173/game`) in a browser and make it full screen.
  The IP address can change after a while; the current address is always at the bottom of the workshop.
  If you accidentally open the address without `/game`, the workshop sends you on to the game by itself.
- Click once in the game (for sound and gamepad). Pair the gamepad with *that* laptop.
- Make sure it doesn't go to sleep while you play. Is it a Mac? Then this one line in Terminal does it all
  (full screen, sound on, stays awake):
  ```bash
  caffeinate -dis & open -na 'Google Chrome' --args --new-window --app=http://<ip>:5173/game --start-fullscreen --autoplay-policy=no-user-gesture-required
  ```

## 4. Every time

1. Open Claude Desktop and the session of this game (or a new one in this folder).
2. Press the clicker and say something. At the start of a session Claude sets up the dev server and the workshop itself.
3. Open the game on the second laptop (address at the bottom of the workshop).

Leave this Mac open and on: if it sleeps, Claude pauses.

- **Glass ding** = done. **Funk sound** = Claude is waiting for something on the laptop.
- Saying "back" or "undo" (in your language) undoes the last wish.
- New character: three pictures on the workshop, say "the second one". The 3D model appears in the game by itself
  a few minutes later, and the workshop shows it rotating.
