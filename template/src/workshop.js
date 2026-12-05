// The workshop: the only screen for the makers (side panel in Claude Desktop, http://localhost:5173/).
// What it shows comes from workshop/screen.js; at the bottom always what Claude is doing and the Gemini/Meshy progress.
// New things to show belong here as a new `kind`, never on a page of their own.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { screen } from '../workshop/screen.js';
import { model, updateModels } from './models.js';
import list from './models.json';

const heading = document.getElementById('heading');
const content = document.getElementById('content');
const renderers = []; // { render(dt) } per 3D panel
const clock = new THREE.Clock();

const KINDS = { idle, choice, model: showModel, measure };
(KINDS[screen.kind] ?? idle)(screen);

(function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  updateModels(dt);
  for (const r of renderers) r.render(dt);
  requestAnimationFrame(loop);
})();

// --- Kinds ---

async function idle({ text }) {
  heading.textContent = '';
  content.innerHTML = `<div class="idle"><div class="big"></div><ul class="recent"></ul></div>`;
  content.querySelector('.big').textContent = text || 'Tell me what you want!';
  try {
    const wishes = await (await fetch('/recent.json')).json();
    const ul = content.querySelector('.recent');
    for (const w of wishes) ul.append(Object.assign(document.createElement('li'), { textContent: w }));
  } catch {}
}

function choice({ question, options = [] }) {
  heading.textContent = question ?? 'Pick one!';
  if (!options.length) {
    content.innerHTML = `<div class="idle"><div class="big">Drawing...</div></div>`;
    return;
  }
  const grid = Object.assign(document.createElement('div'), { className: 'options' });
  content.replaceChildren(grid);
  options.forEach((option, i) => {
    const panel = Object.assign(document.createElement('div'), { className: 'option' });
    panel.innerHTML = `<div class="number">${i + 1}</div><div class="title"></div>`;
    panel.querySelector('.title').textContent = option.title;
    grid.append(panel);
    if (option.image) panel.prepend(Object.assign(document.createElement('img'), { src: option.image }));
    else if (option.make) {
      const v = panel3d(panel, '#2a2e3a');
      option.make(v.turntable, v.scene, THREE);
      v.frame();
      v.update = (dt) => option.update?.(dt, v.turntable);
    }
  });
}

function showModel({ name, names, text }) {
  // One model, or several side by side ({ kind: 'model', names: ['kid', 'juf'] }).
  names ??= [name];
  heading.textContent = text ?? names.join(' + ');
  const stage = Object.assign(document.createElement('div'), { className: 'stage' });
  stage.innerHTML = '<div class="clip"></div>';
  content.replaceChildren(stage);
  const v = panel3d(stage, '#2a2e3a');
  const n = names.length;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2 + 0.5 * (n - 1), 64), new THREE.MeshStandardMaterial({ color: '#3a3f4d' }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  v.scene.add(floor);
  const models = names.map((nm, i) => {
    const m = model(nm, undefined, { height: 1 });
    m.object.position.x = (i - (n - 1) / 2) * 0.9;
    v.turntable.add(m.object);
    return m;
  });
  v.camera.position.set(0, 0.75, 2.4 + 0.9 * (n - 1));
  v.camera.lookAt(0, 0.5, 0);

  // Every animation in turn, a few seconds each.
  const clips = list[names[0]]?.clips ?? [];
  const label = stage.querySelector('.clip');
  label.hidden = !clips.length;
  let i = -1;
  const next = () => {
    if (!clips.length) return;
    i = (i + 1) % clips.length;
    for (const m of models) m.play(clips[i], { once: ['death', 'attack', 'hit'].includes(clips[i]) });
    label.textContent = clips[i];
  };
  next();
  setInterval(next, 3500);
}

function measure({ text }) {
  heading.textContent = text ?? 'Click here once and press the buttons';
  content.innerHTML = '<div class="measure"><div class="last">…</div><pre></pre></div>';
  const last = content.querySelector('.last');
  const log = content.querySelector('pre');
  window.keys = []; // also for Claude to read
  for (const type of ['keydown', 'keyup']) {
    addEventListener(type, (e) => {
      e.preventDefault();
      const mods = ['ctrlKey', 'altKey', 'shiftKey', 'metaKey'].filter((k) => e[k]).map((k) => k.replace('Key', ''));
      window.keys.push({ type, key: e.key, code: e.code, mods, repeat: e.repeat });
      if (type === 'keydown' && !e.repeat) last.textContent = `${mods.length ? `${mods.join('+')}+` : ''}${e.key}`;
      log.textContent = `${type.padEnd(7)} ${e.code}${mods.length ? ` +${mods}` : ''}${e.repeat ? ' (repeat)' : ''}\n${log.textContent}`;
    });
  }
}

// --- A 3D panel that gets its size from the layout ---

function panel3d(element, background) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  element.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight('#ffffff', '#444444', 1.0));
  const sun = new THREE.DirectionalLight('#fff3e0', 2.2);
  sun.position.set(2, 4, 3);
  sun.castShadow = true;
  scene.add(sun);
  const turntable = new THREE.Group();
  scene.add(turntable);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1000);

  const v = {
    scene, camera, turntable, update: null,
    /** Puts the camera so that everything on the turntable is in view. */
    frame() {
      const box = new THREE.Box3().setFromObject(turntable);
      if (box.isEmpty()) return;
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3()).length();
      camera.position.copy(center).add(new THREE.Vector3(0, size * 0.35, size * 1.3));
      camera.lookAt(center);
    },
    render(dt) {
      const { clientWidth: w, clientHeight: h } = element;
      if (!w || !h) return;
      if (renderer.domElement.width !== w || renderer.domElement.height !== h) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      turntable.rotation.y += dt * 0.5;
      v.update?.(dt);
      renderer.render(scene, camera);
    },
  };
  renderers.push(v);
  return v;
}

// --- At the bottom: what Claude is doing and the Gemini/Meshy progress ---

const STATUS = { listening: '🎙️ Listening...', building: '✨ Claude is building...', done: '✅ Done!' };
const statusDiv = document.getElementById('status');
const progressDiv = document.getElementById('progress');

async function poll() {
  try {
    const [{ s, t }, progress] = await Promise.all([
      fetch('/status.json').then((r) => r.json()),
      fetch('/progress.json').then((r) => r.json()),
    ]);
    statusDiv.textContent = s === 'done' && Date.now() - t > 4000 ? '' : (STATUS[s] ?? '');
    progressDiv.innerHTML = Object.entries(progress)
      .map(([name, st]) => {
        const p = st.percent ?? 0;
        const failed = st.text.startsWith('Failed');
        return `<div class="step${failed ? ' error' : ''}"><b>${name}</b> ${st.text}${st.percent != null ? ` · ${p}%` : ''}
          <div class="bar"><i style="width:${failed ? 100 : p}%"></i></div></div>`;
      })
      .join('');
  } catch {}
  setTimeout(poll, 500);
}
poll();

// The game address for the second laptop, always at the bottom.
fetch('/address.json')
  .then((r) => r.json())
  .then(({ game }) => {
    if (game) document.getElementById('address').innerHTML = `Game on the second laptop: <b>${game}</b>`;
  })
  .catch(() => {});
