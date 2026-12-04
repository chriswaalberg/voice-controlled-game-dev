# Reads one setting from ~/.config/voice-controlled-game-dev/settings.json (not secret; the keys live in .env).
#   source lib/settings.sh; setting language; setting gamesFolder   (empty if missing; ~ is expanded)
SETTINGS_FILE="$HOME/.config/voice-controlled-game-dev/settings.json"
setting() {
  [ -f "$SETTINGS_FILE" ] || return 0
  node -e 'const v = (JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))[process.argv[2]] ?? "") + "";
           console.log(v.replace(/^~(?=\/|$)/, require("os").homedir()))' "$SETTINGS_FILE" "$1"
}
