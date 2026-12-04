#!/bin/bash
# Checks this Mac for everything voice controlled game development needs. Changes nothing.
# Keys: only says whether each one is filled in, never shows a value.
#   <skill folder>/check_setup.sh
skill="$(cd "$(dirname "$0")" && pwd)"
env_file="$HOME/.config/voice-controlled-game-dev/.env"
source "$skill/lib/settings.sh"
games="$(setting gamesFolder)"
missing=0

ok()   { printf '  OK       %s\n' "$1"; }
miss() { printf '  MISSING  %s  ->  %s\n' "$1" "$2"; missing=$((missing + 1)); }

echo "This Mac (the one you talk to):"
[ "$(uname)" = Darwin ] && ok "macOS" || miss "macOS" "the clicker and scripts only work on a Mac"
[ -d /Applications/Claude.app ] && ok "Claude Desktop" || miss "Claude Desktop" "https://claude.ai/download (use the Code tab)"
command -v brew >/dev/null && ok "Homebrew" || miss "Homebrew" "https://brew.sh"
if command -v node >/dev/null; then
  v="$(node -p 'process.versions.node')"
  IFS=. read -r major minor _ <<<"$v"
  if [ "$major" -gt 20 ] || { [ "$major" -eq 20 ] && [ "$minor" -ge 19 ]; }; then ok "Node $v"
  else miss "Node $v is too old" "brew install node (needs 20.19 or newer)"; fi
else miss "Node" "brew install node"; fi
command -v git >/dev/null && ok "git" || miss "git" "xcode-select --install"
[ -d /Applications/Handy.app ] && ok "Handy (speech to text)" || miss "Handy (speech to text)" "https://handy.computer, then README step 2"
[ -d /Applications/Hammerspoon.app ] && ok "Hammerspoon (clicker)" || miss "Hammerspoon (clicker)" "brew install --cask hammerspoon, then README step 1"
if grep -qsF "${skill#"$HOME"}/hammerspoon/init.lua" "$HOME/.hammerspoon/init.lua"; then ok "Hammerspoon config line"
else miss "Hammerspoon config line" "add dofile(\"$skill/hammerspoon/init.lua\") to ~/.hammerspoon/init.lua"; fi

echo "Settings (in $SETTINGS_FILE):"
lang="$(setting language)"
[ -n "$lang" ] && ok "Language: $lang" || miss "Language" "\"language\": a code like en, de or fr"
[ -n "$games" ] && ok "Games folder: $games" || miss "Games folder" "\"gamesFolder\": where your games go"


echo "API keys (in $env_file):"
for k in GEMINI_API_KEY MESHY_API_KEY ELEVENLABS_API_KEY; do
  if grep -qs "^${k}=..*" "$env_file"; then ok "$k"; else miss "$k" "see README step 0"; fi
done

echo "Games:"
if [ -n "$games" ] && [ -d "$games" ]; then
  n=$(find "$games" -mindepth 2 -maxdepth 2 -name CLAUDE.md | wc -l | tr -d ' ')
  ok "$games ($n games)"
else echo "  (none yet: the first new game makes the folder)"; fi

echo "Can't check from here: a presentation clicker, the second laptop with a browser, both on the same Wi-Fi (README step 3)."
echo "Full guide: $skill/template/README.md"
[ "$missing" -eq 0 ] && echo "All set." || echo "$missing thing(s) to do."
