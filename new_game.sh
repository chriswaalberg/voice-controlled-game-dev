#!/bin/bash
# Make a new voice controlled game from the template: <gamesFolder>/<name> (gamesFolder from settings.json), own git repo, packages installed.
#   <skill folder>/new_game.sh space-pirates
set -euo pipefail
naam="${1:?usage: new_game.sh <name> (lowercase, dashes)}"
[[ "$naam" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "Name must be lowercase letters, digits and dashes: $naam" >&2; exit 1; }
skill="$(cd "$(dirname "$0")" && pwd)"
source "$skill/lib/settings.sh"
games="$(setting gamesFolder)"
[ -n "$games" ] || { echo "No gamesFolder in $SETTINGS_FILE yet: do the first time setup." >&2; exit 1; }
doel="$games/$naam"
[ -e "$doel" ] && { echo "Already exists: $doel" >&2; exit 1; }
mkdir -p "$(dirname "$doel")"
rsync -a --exclude node_modules --exclude .DS_Store "$skill/template/" "$doel/"
cd "$doel"
sed -i '' "s/\"name\": \"voice-controlled-game\"/\"name\": \"$naam\"/" package.json
sed -i '' "s#<skill folder>#${skill/#$HOME/~}#g" CLAUDE.md  # where this skill lives, for copying improvements back
npm install --silent --no-audit --no-fund
git init -q -b main
git add -A
git commit -q -m "New game: $naam (from the voice-controlled-game-dev template)"
[ -f "$HOME/.config/voice-controlled-game-dev/.env" ] || echo "Note: no API keys yet in ~/.config/voice-controlled-game-dev/.env (Gemini, Meshy, ElevenLabs)."
echo "Ready: $doel"
