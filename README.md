# Voice controlled game development

**Sculpt a 3D game with your voice.**

A sculptor doesn't start with a plan. They grab a lump of clay, push it into a rough shape, step back,
look, and keep shaping until it feels right.

This works the same way. The clay is your game, and your voice does the shaping. Say *"a kart race on the
Nürburgring"* and a rough track appears. Step back, look at the big screen, and shape on: *"steeper hills"*,
*"more fans on the grandstands"*, *"my own kart"*. Three designs come up, you say *"the second one"*, and minutes
later it stands on the grid as a real 3D model. Don't like a change? Say *"undo"* and the clay springs back.

No code, no keyboard. Just ideas, out loud, in any language.

![You talk into a microphone with a clicker, Claude works on the laptop, you play on the big screen](docs/how-it-looks.png)

## How it works

1. **You talk.** Click, speak your wish, click again. No keyboard needed.
2. **Claude builds.** Code, lighting, effects, sounds: straight into the game.
3. **You pick.** For a new character Claude shows three designs. Say "the second one" and a few minutes later
   it walks around in your game as a real 3D model.
4. **You play.** On the second laptop, preferably on a big screen.

## What you need

- A **Mac** with [Claude Desktop](https://claude.ai/download) (the one you talk to)
- A **second laptop** with a browser (any computer, nothing to install)
- A **presentation clicker**, the free speech-to-text app [Handy](https://handy.computer) and the free
  [Hammerspoon](https://www.hammerspoon.org), which turns the clicker into a talk button
- Accounts at **Gemini**, **Meshy** and **ElevenLabs** for the pictures, 3D models and sounds (paid, per use)

## Install

1. Put this folder in your Claude skills folder, for example:
   ```bash
   git clone https://github.com/chriswaalberg/voice-controlled-game-dev.git ~/.claude/skills/voice-controlled-game-dev
   ```
2. In Claude Desktop, open the **Code** tab and say **"first time setup"**.
   Claude asks your language and where your games should go, checks what is missing and walks you through it, one step at a time.
3. Say **"new game"** and tell Claude what you want to make.

Want to look ahead? The full guide is in [template/README.md](template/README.md).

## Good to know

- **Your keys stay on your Mac**, in `~/.config/voice-controlled-game-dev/.env`. Claude never reads them,
  and they never end up in a game or in git.
- **Every game is its own folder**, in a place you choose, with its own history:
  say "undo" and the last wish is gone.
- **Costs** of every paid call are noted in the game's `CREDITS.md`.

## Thanks

Inspired by Bram and Benjamin from [Q42](https://www.q42.nl).

## License

[MIT](LICENSE): use it, change it, share it.
