#!/bin/bash
# Make a new voice controlled game from the template: ~/Documents/Coding/VoiceControlledGameDev/<name>, own git repo, packages installed.
#   ~/.claude/skills/voice-controlled-game-dev/new_game.sh space-pirates
set -euo pipefail
naam="${1:?usage: new_game.sh <name> (lowercase, dashes)}"
[[ "$naam" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "Name must be lowercase letters, digits and dashes: $naam" >&2; exit 1; }
skill="$(cd "$(dirname "$0")" && pwd)"
doel="$HOME/Documents/Coding/VoiceControlledGameDev/$naam"
[ -e "$doel" ] && { echo "Already exists: $doel" >&2; exit 1; }
mkdir -p "$(dirname "$doel")"
rsync -a --exclude node_modules --exclude .DS_Store "$skill/template/" "$doel/"
cd "$doel"
sed -i '' "s/\"name\": \"voice-controlled-game\"/\"name\": \"$naam\"/" package.json
npm install --silent --no-audit --no-fund
git init -q -b main
git add -A
git commit -q -m "New game: $naam (from the voice-controlled-game-dev template)"
[ -f "$HOME/.config/voice-controlled-game-dev/.env" ] || echo "Note: no API keys yet in ~/.config/voice-controlled-game-dev/.env (Gemini, Meshy, ElevenLabs)."
echo "Ready: $doel"
