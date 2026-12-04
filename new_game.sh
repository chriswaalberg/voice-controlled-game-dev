#!/bin/bash
# Make a new voice game from the template: ~/Documents/Coding/VoiceGames/<name>, own git repo, packages installed.
#   ~/.claude/skills/voice-game/new_game.sh space-pirates
set -euo pipefail
naam="${1:?usage: new_game.sh <name> (lowercase, dashes)}"
[[ "$naam" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "Name must be lowercase letters, digits and dashes: $naam" >&2; exit 1; }
skill="$(cd "$(dirname "$0")" && pwd)"
doel="$HOME/Documents/Coding/VoiceGames/$naam"
[ -e "$doel" ] && { echo "Already exists: $doel" >&2; exit 1; }
mkdir -p "$(dirname "$doel")"
rsync -a --exclude node_modules --exclude .DS_Store "$skill/template/" "$doel/"
cd "$doel"
sed -i '' "s/\"name\": \"voice-game\"/\"name\": \"$naam\"/" package.json
npm install --silent --no-audit --no-fund
git init -q -b main
git add -A
git commit -q -m "New voice game: $naam (from the voice-game template)"
[ -f "$HOME/.config/voice-game/.env" ] || echo "Note: no API keys yet in ~/.config/voice-game/.env (Gemini, Meshy, ElevenLabs)."
echo "Ready: $doel"
