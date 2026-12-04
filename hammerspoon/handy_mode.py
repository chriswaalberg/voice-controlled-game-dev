#!/usr/bin/env python3
# Puts Handy in game dev mode or back to normal: python3 handy_mode.py game|normal
# Handy has no profiles; this script only changes the few settings that differ.
# Hammerspoon calls it while Handy is closed (Handy reads its settings at startup).
import json, os, sys

DIR = os.path.expanduser('~/Library/Application Support/com.pais.handy')
STORE = os.path.join(DIR, 'settings_store.json')
NORMAL = os.path.join(DIR, 'voicegame_normal.json')  # your own settings, saved when switching to game mode

# The makers' language (a code like en, de, fr) is "language" in ~/.config/voice-controlled-game-dev/settings.json; missing = auto.
SETTINGS = os.path.expanduser('~/.config/voice-controlled-game-dev/settings.json')
LANG = json.load(open(SETTINGS)).get('language', '') if os.path.exists(SETTINGS) else ''
# start_hidden: Handy restarts on every mode switch; its window must not pop up over Claude.
GAME = {'auto_submit': True, 'auto_submit_key': 'enter', 'selected_language': LANG or 'auto', 'start_hidden': True,
        'shortcut': 'option_left+space'}
DEFAULT_NORMAL = {'auto_submit': False, 'auto_submit_key': 'enter', 'selected_language': 'auto', 'start_hidden': False,
                  'shortcut': 'fn'}
KEYS = ('auto_submit', 'auto_submit_key', 'selected_language', 'start_hidden')


def read(s):
    return {**{k: s.get(k, DEFAULT_NORMAL[k]) for k in KEYS},
            'shortcut': s['bindings']['transcribe']['current_binding']}


def write(s, w):
    for k in KEYS:
        s[k] = w.get(k, DEFAULT_NORMAL[k])  # older saved settings may lack a key
    s['bindings']['transcribe']['current_binding'] = w['shortcut']


mode = sys.argv[1] if len(sys.argv) > 1 else ''
if mode not in ('game', 'normal'):
    sys.exit('usage: handy_mode.py game|normal')
data = json.load(open(STORE))
s = data['settings']
if mode == 'game':
    if read(s)['shortcut'] != GAME['shortcut']:  # still in normal mode: save that first
        json.dump(read(s), open(NORMAL, 'w'), indent=2)
    write(s, GAME)
else:
    write(s, json.load(open(NORMAL)) if os.path.exists(NORMAL) else DEFAULT_NORMAL)
tmp = STORE + '.tmp'
json.dump(data, open(tmp, 'w'), indent=2, ensure_ascii=False)
os.replace(tmp, STORE)
print(mode, read(s))
