// Keyboard (WASD/arrows + space) and gamepad in one.
//
//   import { input } from './input.js';
//   // every frame:
//   input.update();
//   input.x, input.y               // -1..1 (left/right, back/forward; forward = +1)
//   input.jump                     // true while space / ✕ is held
//   input.jumpPressed              // true in the frame it was just pressed
//   input.action, input.actionPressed      // E / Enter / R2: use, pick up, talk
//   input.lookX, input.lookY       // right stick; input.mouseX/mouseY: mouse dragged (pixels)
//   input.crouch                   // a toggle: Shift / C, or ○ / left stick press
// More buttons: see BUTTONS below (each one has `<name>` and `<name>Pressed`). Rename or add as the game needs.
import { CONFIG } from './config.js';

const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea')) return; // typing in a text field (a name, a chat): not game controls
  keys.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

// Looking around: two fingers on the trackpad, dragging the mouse, or the right stick.
let mouseDx = 0, mouseDy = 0, dragging = false;
addEventListener('pointerdown', (e) => { dragging = true; e.target.setPointerCapture?.(e.pointerId); });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', (e) => { if (dragging) { mouseDx += e.movementX; mouseDy += e.movementY; } });
// MacBook trackpad: swiping with two fingers = looking around.
addEventListener('wheel', (e) => {
  e.preventDefault();
  mouseDx -= e.deltaX * 0.6;
  mouseDy -= e.deltaY * 0.6;
}, { passive: false });

// PlayStation 5 controller (DualSense) and other pads. Chrome and Safari usually report the DualSense in the
// standard layout (mapping 'standard': 0 = ✕, 1 = ○, 2 = ▢, 3 = △, 4/5 = L1/R1, 6/7 = L2/R2, 8 = Create,
// 9 = Options, 10/11 = L3/R3, 12-15 = d-pad, 16 = PS, 17 = touchpad). If it arrives 'raw' (e.g. Firefox),
// it is converted to that standard here.
const isSony = (pad) => /054c|dualsense|dualshock|wireless controller|playstation/i.test(pad.id);
const RAW_PS = [2, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17]; // raw button i → standard button
function readPad(pad) {
  if (pad.mapping === 'standard' || !isSony(pad)) {
    return { b: (i) => !!pad.buttons[i]?.pressed, ax: (i) => pad.axes[i] ?? 0 };
  }
  const std = [];
  RAW_PS.forEach((s, r) => { std[s] = pad.buttons[r]?.pressed; });
  // D-pad as a 'hat' axis (last axis): -1 = up, then clockwise in steps of 2/7.
  const hat = pad.axes[9] ?? 2;
  if (hat >= -1.01 && hat <= 1.01) {
    const step = Math.round((hat + 1) * 3.5); // 0 = up, 2 = right, 4 = down, 6 = left
    std[12] = step === 7 || step <= 1;
    std[15] = step >= 1 && step <= 3;
    std[13] = step >= 3 && step <= 5;
    std[14] = step >= 5 && step <= 7;
  }
  // Raw axes: 0/1 = left stick, 2 = right x, 5 = right y.
  const axes = [pad.axes[0], pad.axes[1], pad.axes[2], pad.axes[5]];
  return { b: (i) => !!std[i], ax: (i) => axes[i] ?? 0 };
}

// A message when a controller connects, so you can see it works.
addEventListener('gamepadconnected', (e) => {
  const name = isSony(e.gamepad) ? 'PlayStation controller' : 'Controller';
  const el = document.createElement('div');
  el.textContent = `🎮 ${name} connected!`;
  el.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:50;padding:16px 32px;'
    + 'border-radius:18px;background:rgba(0,0,0,.7);color:#fff;font:bold 36px system-ui;pointer-events:none;transition:opacity .6s';
  document.body.append(el);
  setTimeout(() => { el.style.opacity = '0'; }, 2500);
  setTimeout(() => el.remove(), 3200);
  rumble(0.6, 200);
});

/** Makes the controller rumble (strength 0..1, duration in ms). Does nothing if the pad or browser can't. */
export function rumble(strength = 1, ms = 300) {
  for (const pad of navigator.getGamepads?.() ?? []) {
    pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 }).catch?.(() => {});
  }
}

// Round dead zone (both axes together, like shooters do) with a smooth transition and an optional curve.
// Returns [x, y]; inside the dead zone 0, outside scaled to 0..1 so there is no jump.
function stick(x, y, deadZone, curve = 1) {
  const length = Math.hypot(x, y);
  if (length <= deadZone) return [0, 0];
  const k = Math.pow(Math.min(1, (length - deadZone) / (1 - deadZone)), curve) / length;
  return [x * k, y * k];
}

// Every button: keyboard codes, standard pad buttons, and the names for on-screen hints [keyboard, controller].
// Layout like shooters on the PlayStation.
const BUTTONS = {
  jump:   { keys: ['Space'],                    pad: [0],      hint: ['space', '✕'] },
  crouch: { keys: ['ShiftLeft', 'ShiftRight', 'KeyC'], pad: [1, 10], hint: ['Shift', '○'] },
  reload: { keys: ['KeyR'],                     pad: [2],      hint: ['R', '▢'] },
  view:   { keys: ['KeyV'],                     pad: [3],      hint: ['V', '△'] },   // switch first / third person
  light:  { keys: ['KeyF', 'KeyL'],             pad: [4],      hint: ['F', 'L1'] },
  throw:  { keys: ['KeyT'],                     pad: [5],      hint: ['T', 'R1'] },
  item:   { keys: ['KeyG'],                     pad: [6],      hint: ['G', 'L2'] },
  action: { keys: ['KeyE', 'Enter'],            pad: [7],      hint: ['E', 'R2'] },
  map:    { keys: ['KeyM', 'Tab'],              pad: [17, 8],  hint: ['M', 'touchpad'] },
  menu:   { keys: ['KeyH'],                     pad: [9],      hint: ['H', 'Options'] },
  swap:   { keys: ['KeyQ'],                     pad: [11],     hint: ['Q', 'R3'] },
};
const TOGGLES = ['crouch']; // press once = on, press again = off

/** Name of the button for an action ('action', 'jump', ...), as the player has to press it right now. */
export const buttonName = (name) => BUTTONS[name].hint[input.pad ? 1 : 0];

export const input = {
  x: 0,
  y: 0,
  lookX: 0,             // right stick: -1..1
  lookY: 0,
  mouseX: 0,            // pixels dragged since the previous frame
  mouseY: 0,
  pad: false,           // true if the last input came from a controller (not keyboard/mouse)
  ...Object.fromEntries(Object.keys(BUTTONS).flatMap((n) => [[n, false], [`${n}Pressed`, false]])),
  update() {
    const k = (codes) => codes.some((c) => keys.has(c));
    let x = (k(['KeyD', 'ArrowRight']) ? 1 : 0) - (k(['KeyA', 'ArrowLeft']) ? 1 : 0);
    let y = (k(['KeyW', 'ArrowUp']) ? 1 : 0) - (k(['KeyS', 'ArrowDown']) ? 1 : 0);
    const held = Object.fromEntries(Object.entries(BUTTONS).map(([n, b]) => [n, k(b.keys)]));

    if (keys.size || mouseDx || mouseDy) this.pad = false;
    this.mouseX = mouseDx; this.mouseY = mouseDy;
    mouseDx = mouseDy = 0;
    let sumLookX = 0, sumLookY = 0;
    for (const pad of navigator.getGamepads?.() ?? []) {
      if (!pad) continue;
      const { b, ax } = readPad(pad);
      const [lx, ly] = stick(ax(0), ax(1), CONFIG.pad.deadZoneLeft);
      const [rx, ry] = stick(ax(2), ax(3), CONFIG.pad.deadZoneRight, CONFIG.pad.curve);
      if (pad.buttons.some((btn) => btn?.pressed) || lx || ly || rx || ry) this.pad = true;
      x += lx + (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
      y += -ly + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
      for (const [n, btn] of Object.entries(BUTTONS)) held[n] ||= btn.pad.some(b);
      sumLookX += rx;
      sumLookY += ry;
    }
    this.lookX = Math.max(-1, Math.min(1, sumLookX));
    this.lookY = Math.max(-1, Math.min(1, sumLookY));
    this.x = Math.max(-1, Math.min(1, x));
    this.y = Math.max(-1, Math.min(1, y));
    for (const [n, down] of Object.entries(held)) {
      const pressed = down && !this[`_${n}Down`];
      this[`_${n}Down`] = down;
      this[`${n}Pressed`] = pressed;
      if (TOGGLES.includes(n)) { if (pressed) this[n] = !this[n]; } else this[n] = down;
    }
  },
};
