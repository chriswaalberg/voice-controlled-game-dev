# Voice game: what you need to do yourself

About 10 minutes, once. After that, no keyboard ever again: just talking and the clicker.

## What it looks like
- **This MacBook:** Claude Desktop, with the conversation on the left and the **workshop** in the side panel on the right
  (`http://localhost:5173/`). Everything you need to see shows up on the workshop: choice sheets, new models,
  Gemini/Meshy progress and the latest wishes. There is never a second page.
- **The other MacBook:** only the game, full screen. Its address (`http://<ip>:5173/game`) is always at the bottom of the workshop.

## 0. API keys (once per Mac)

Put the keys in `~/.config/voice-game/.env` (shared by every voice game; a game's own `.env` wins if it has one):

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
- Menu bar icon → **Open Config**, put this line in `~/.hammerspoon/init.lua`:
  ```lua
  dofile(os.getenv("HOME") .. "/.claude/skills/voice-game/hammerspoon/init.lua")
  ```
- Menu bar icon → **Reload Config**. You'll see "🎮 Voice game mode on".

The clicker works for whichever voice game is open in Claude Desktop: nothing to change per game.

The menu bar now has one switch: **🎮** = voice game mode, **💬** = normal. One click switches everything:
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
- **Language**: Dutch.
- You don't have to do this by hand: the 🎮/💬 switch changes Handy (Handy restarts briefly).
  Your own settings are saved when switching to 🎮 and restored with 💬.

## 3. The other MacBook

- Both Macs on the same Wi-Fi network.
- On that Mac, paste in Terminal (game full screen, Mac stays awake), with the address from the bottom of the workshop:
  ```bash
  caffeinate -dis & open -na 'Google Chrome' --args --new-window --app=http://<ip>:5173/game --start-fullscreen --autoplay-policy=no-user-gesture-required
  ```
  The IP address can change after a while; the current address is always at the bottom of the workshop.
  If you accidentally open the address without `/game`, the workshop sends you on to the game by itself.
- Click once in the game (for sound and gamepad). Pair the gamepad with *that* Mac.

## 4. Every time

1. Open Claude Desktop and the session of this game (or a new one in this folder).
2. Press the clicker and say something. At the start of a session Claude sets up the dev server and the workshop itself.
3. Open the game on the other Mac (address at the bottom of the workshop).

Leave this Mac open and on: if it sleeps, Claude pauses.

- **Glass ding** = done. **Funk sound** = Claude is waiting for something on the laptop.
- Saying "terug" or "ongedaan" undoes the last wish.
- New character: three pictures on the workshop, say "de tweede". The 3D model appears in the game by itself
  a few minutes later, and the workshop shows it rotating.
