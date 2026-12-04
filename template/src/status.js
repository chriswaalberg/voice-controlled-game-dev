// Optional status badge: what Claude is doing, big at the bottom of a page: "Listening...", "Claude is building...",
// "Done!" (with a ding). Reads /status.json (set by Hammerspoon and the hooks via /status?s=...).
// NOT loaded by default: the game screen stays clean and the workshop shows the status itself.
// To show it somewhere anyway, add <script type="module" src="/src/status.js"></script> to that page.
const badge = document.createElement('div');
Object.assign(badge.style, {
  position: 'fixed', left: '50%', bottom: '40px', transform: 'translateX(-50%)', zIndex: 1000,
  padding: '18px 40px', borderRadius: '999px', background: 'rgba(15,17,23,.82)', color: '#fff',
  font: '800 44px/1.2 system-ui, sans-serif', pointerEvents: 'none', transition: 'opacity .3s', opacity: 0,
});
document.body.append(badge);

const TEXT = { listening: '🎙️ Listening...', building: '✨ Claude is building...', done: '✅ Done!' };
let previous = null;
let hideTimer;

function ding() {
  const ctx = (ding.ctx ??= new AudioContext());
  ctx.resume();
  [880, 1320].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + i * 0.12;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.55);
  });
}

async function poll() {
  try {
    const { s, t } = await (await fetch('/status.json')).json();
    const key = `${s}${t}`;
    // On (re)load: show what is happening now, without a ding.
    if (previous === null && s !== 'done' && TEXT[s]) {
      badge.textContent = TEXT[s];
      badge.style.opacity = 1;
    } else if (previous !== null && key !== previous) {
      clearTimeout(hideTimer);
      badge.textContent = TEXT[s] ?? '';
      badge.style.opacity = TEXT[s] ? 1 : 0;
      if (s === 'done') {
        ding();
        hideTimer = setTimeout(() => (badge.style.opacity = 0), 2500);
      }
    }
    previous = key;
  } catch {}
  setTimeout(poll, 300);
}
poll();
