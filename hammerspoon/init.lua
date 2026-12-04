-- Voice controlled game development: a presentation clicker as microphone button, for Claude Desktop.
-- Machine-wide: works for whichever game is open in Claude Desktop (it talks to http://localhost:5173).
--
-- Installation: see the template's README.md (short: install Hammerspoon, grant Accessibility, put this line in
-- ~/.hammerspoon/init.lua:
--   dofile("<skill folder>/hammerspoon/init.lua")   (the first time setup writes it with the real path)
-- and "Reload Config").
--
-- How it works (measured: the clicker sends PageDown and PageUp):
--   Next     (PageDown): 1st press = Claude to the front, click in the input field, Handy listens;
--                        2nd press = Handy stops, pastes and presses Enter (Auto Submit in Handy).
--   Previous (PageUp):   short: while listening = throw the recording away, otherwise = interrupt Claude (Esc);
--                        long (2 s): fresh start (/clear).
--
-- Handy's shortcut for "Transcribe" must equal HANDY_MODS + HANDY_KEY.

local CLAUDE_APP   = "Claude"
local HANDY_MODS   = {"alt"}      -- Option + Space
local HANDY_KEY    = "space"
local BUTTON_TALK  = "pagedown"
local BUTTON_STOP  = "pageup"
local GAME         = "http://localhost:5173"
local HERE         = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"  -- this file's folder, wherever the skill lives
local HANDY_SCRIPT = HERE .. "handy_mode.py"

local voice = {}
local listening = false
local lastStop = 0

local function notify(text, duration)
  hs.alert.closeAll()
  hs.alert.show(text, { textSize = 40, radius = 18, fadeInDuration = 0.05 }, hs.screen.mainScreen(), duration)
end

-- The workshop shows what is happening; see src/workshop.js and the /status endpoint in vite.config.js.
local function setStatus(s)
  hs.http.asyncGet(GAME .. "/status?s=" .. s, nil, function() end)
end

-- Find the conversation's input field: the lowest editable text box in the Claude window.
local function findInput(element, depth, best)
  if depth > 40 then return best end
  local role = element:attributeValue("AXRole")
  if role == "AXTextArea" or (role == "AXTextField" and element:attributeValue("AXEditable") ~= false) then
    local f = element:attributeValue("AXFrame")
    if f and f.w > 200 and (not best or f.y > best.frame.y) then
      best = { element = element, frame = f }
    end
  end
  -- Skip the side panel's content (the workshop): there is no input field there.
  if role == "AXWebArea" and element:attributeValue("AXTitle") == "Workshop" then return best end
  for _, child in ipairs(element:attributeValue("AXChildren") or {}) do
    best = findInput(child, depth + 1, best)
  end
  return best
end

local function clickInput(app)
  local ax = hs.axuielement.applicationElement(app)
  ax:setAttributeValue("AXManualAccessibility", true) -- Electron: switch on the accessibility tree
  local window = ax:attributeValue("AXFocusedWindow") or ax:attributeValue("AXMainWindow")
  local field = window and findInput(window, 0, nil)
  if field then
    local f = field.frame
    local mouse = hs.mouse.absolutePosition()
    hs.eventtap.leftClick({ x = f.x + f.w / 2, y = f.y + math.min(f.h / 2, 20) })
    hs.mouse.absolutePosition(mouse)
  else
    print("game dev: input field not found, Handy pastes wherever the focus is")
  end
end

-- Claude to the front, then click in its input field, then done(). The click waits until Claude really is in
-- front: otherwise it can land on a window that is still on top (Handy's, after a restart) and the text goes there.
local function claudeReadyForInput(done)
  done = done or function() end
  local handy = hs.application.get("Handy")
  if handy then handy:hide() end -- Handy keeps listening while hidden; its window must not catch the click
  local app = hs.application.get(CLAUDE_APP)
  if not app then hs.application.launchOrFocus(CLAUDE_APP); return done() end
  app:activate(true)
  local tries = 0
  local function check()
    tries = tries + 1
    local front = hs.application.frontmostApplication()
    if front and front:pid() == app:pid() then clickInput(app); return done() end
    if tries >= 30 then print("game dev: Claude did not come to the front"); return done() end
    hs.timer.doAfter(0.05, check)
  end
  check()
end

-- Handy listens to the LEFT Option + Space (option_left+space): really press it, like a finger.
local function handyButton()
  local option = hs.keycodes.map.alt -- 58 = left Option
  hs.eventtap.event.newKeyEvent(option, true):post()
  hs.eventtap.event.newKeyEvent(HANDY_MODS, HANDY_KEY, true):post()
  hs.eventtap.event.newKeyEvent(HANDY_MODS, HANDY_KEY, false):post()
  hs.eventtap.event.newKeyEvent(option, false):post()
end

voice.talk = hs.hotkey.bind({}, BUTTON_TALK, function()
  if not listening then
    claudeReadyForInput(function() hs.timer.doAfter(0.15, handyButton) end)
    listening = true
    notify("🎙️  Listening...", 60)
    setStatus("listening")
  else
    claudeReadyForInput(handyButton)
    listening = false
    notify("✨ Claude is building...", 2)
    setStatus("building")
  end
end)

-- Back button: short = stop (or throw the recording away), long (2 s) = fresh start (/clear; GAME.md keeps the game).
local pressedAt = nil
local discardRecording
local longTimer = nil

-- Cancel Handy's recording with Esc (Handy's cancel key) while Finder is in front:
-- that way Claude doesn't get the Esc and its work on the previous wish just carries on.
discardRecording = function()
  -- activate, not launchOrFocus: that "reopens" Finder, which opens a new window when none is open
  local finder = hs.application.get("com.apple.finder")
  if finder then finder:activate() else hs.application.launchOrFocus("Finder") end
  hs.timer.doAfter(0.15, function() hs.eventtap.keyStroke({}, "escape", 0) end)
  listening = false
  setStatus("away")
end

local function freshStart()
  pressedAt = nil
  local wait = 0
  if listening then discardRecording(); wait = 0.5 end -- first the Esc to Handy, only then Claude to the front
  hs.timer.doAfter(wait, function()
    claudeReadyForInput(function() hs.timer.doAfter(0.4, function()
      hs.eventtap.keyStrokes("/clear")
      hs.timer.doAfter(0.3, function() hs.eventtap.keyStroke({}, "return", 0) end)
    end) end)
  end)
  notify("🧹 Fresh start", 2)
  setStatus("away")
end

voice.stop = hs.hotkey.bind({}, BUTTON_STOP, function()
  -- The clicker repeats the key while you hold it; only the first one counts.
  if pressedAt then return end
  pressedAt = hs.timer.secondsSinceEpoch()
  longTimer = hs.timer.doAfter(2, freshStart)
end, function()
  if longTimer then longTimer:stop() end
  if not pressedAt then return end -- was already a fresh start
  pressedAt = nil
  if hs.timer.secondsSinceEpoch() - lastStop < 2 then return end
  lastStop = hs.timer.secondsSinceEpoch()
  if listening then
    discardRecording()
    notify("🗑️  Thrown away", 1.5)
  else
    local app = hs.application.get(CLAUDE_APP)
    if app then app:activate(true) end
    hs.timer.doAfter(0.1, function() hs.eventtap.keyStroke({}, "escape", 0) end)
    notify("✋ Stopped", 1.5)
  end
end)

-- One switch in the menu bar: 🎮 = game dev mode, 💬 = normal.
-- Turns the clicker on/off, adjusts Handy (shortcut, Auto Submit) and keeps this Mac awake while playing.
-- The mode is remembered, also after a restart.
local function handyMode(mode)
  local handy = hs.application.get("Handy")
  if handy then handy:kill() end
  -- Wait until Handy is really closed (otherwise it writes its old settings back), then adjust and reopen.
  hs.timer.waitUntil(function() return hs.application.get("Handy") == nil end, function()
    local out, ok = hs.execute("/usr/bin/python3 '" .. HANDY_SCRIPT .. "' " .. mode)
    print("game dev: " .. (out or ""))
    if not ok then notify("⚠️ Adjusting Handy failed", 3) end
    hs.execute("/usr/bin/open -g -j -a Handy") -- in the background and hidden: its window must not cover Claude
  end, 0.2)
end

local function setMode(on, quiet)
  hs.settings.set("voicegame.on", on)
  if on then voice.talk:enable(); voice.stop:enable() else voice.talk:disable(); voice.stop:disable() end
  hs.caffeinate.set("displayIdle", on)
  voice.menu:setTitle(on and "🎮" or "💬")
  voice.menu:setTooltip(on and "Game dev mode (click = normal)" or "Normal (click = game dev mode)")
  if not quiet then
    handyMode(on and "game" or "normal")
    notify(on and "🎮 Game dev mode on" or "💬 Normal mode", 2)
  end
end

voice.menu = hs.menubar.new()
voice.menu:setClickCallback(function() setMode(not hs.settings.get("voicegame.on")) end)
setMode(hs.settings.get("voicegame.on") ~= false, true) -- first time: on
notify("🎮 Game dev clicker is on", 2)
return voice
