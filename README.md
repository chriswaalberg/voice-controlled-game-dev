# Voice controlled game development

Build real 3D games just by talking to Claude. You press a clicker, say what you want ("a dragon that breathes fire"),
and Claude builds it. The game runs live on a second laptop next to you (preferably connected to a large screen) and changes while you watch. New characters
become real 3D models (Gemini draws three designs, you pick one, Meshy turns it into a model with animations); sound effects come from ElevenLabs.

Works in any language: you pick yours once, and Claude listens, talks and writes the game texts in it.

## Install (once, on the Mac you talk to)

1. Put this folder at exactly this place (the clicker config points there):
   ```
   ~/.claude/skills/voice-controlled-game-dev/
   ```
   From git (private repo: ask for an invite first): `git clone https://github.com/chriswaalberg/voice-controlled-game-dev.git ~/.claude/skills/voice-controlled-game-dev`.
   From a zip: unpack it and move the folder there (Finder: Go → Go to Folder → `~/.claude/skills`).
2. Open Claude Desktop, go to the **Code** tab, start a session in any folder and say: **"first time setup"** (in your own language is fine).
   Claude asks your language, checks this Mac and walks you through the rest, one step at a time: the API keys (paid), Handy, the clicker,
   and the second laptop (that one installs nothing: it only opens the game in a browser).
3. Then: **"new game"**.

What you need and what it costs: see [template/README.md](template/README.md) ("What you need" and step 0).
Check this Mac any time: `~/.claude/skills/voice-controlled-game-dev/check_setup.sh`.

## Sharing it on
Share this folder (or its git repo) as is. Never share `~/.config/voice-controlled-game-dev/.env` (your keys) and
never put a key in this folder. Your games stay in `~/Documents/Coding/VoiceControlledGameDev/`.
