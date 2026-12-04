# Voice controlled game development

**Build real 3D games just by talking.** Press a clicker, say *"a dragon that breathes fire"*, and Claude builds it.
The game runs on a second laptop next to you and changes while you watch. Works in any language.

## How it works

1. **You talk.** Click, speak your wish, click again. No keyboard needed.
2. **Claude builds.** Code, lighting, effects, sounds: straight into the game.
3. **You pick.** For a new character Claude shows three designs. Say "the second one" and a few minutes later
   it walks around in your game as a real 3D model.
4. **You play.** On the second laptop, preferably on a big screen.

## What you need

- A **Mac** with [Claude Desktop](https://claude.ai/download) (the one you talk to)
- A **second laptop** with a browser (any computer, nothing to install)
- A **presentation clicker** and the free speech-to-text app [Handy](https://handy.computer)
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

## License

[MIT](LICENSE): use it, change it, share it.
