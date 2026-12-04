// Models from Meshy, with a placeholder while the real model is still being made.
//
//   import { model, updateModels } from './models.js';
//   const dragon = model('dragon', () => blockyDragon(), { height: 3 });
//   scene.add(dragon.object);
//   dragon.play('walk');            // figures: idle, walk, run, attack, hit, death
//   // in the game loop:  updateModels(dt);
//
// If <name> is in models.json (scripts/make_model.mjs puts it there), it loads public/models/<name>.glb
// and replaces the placeholder as soon as the model has arrived. Every model is 1 metre tall with its feet at
// y=0; `height` scales it. `onLoad(scene)` is called once the real model is in (for tweaks such as colours).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import list from './models.json';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const mixers = new Set();

export const hasModel = (name) => name in list;

export function model(name, makePlaceholder = () => new THREE.Group(), { height = 1, onLoad = null } = {}) {
  const object = new THREE.Group();
  const placeholder = makePlaceholder();
  object.add(placeholder);

  let mixer = null;
  let actions = {};
  let current = null;
  let wanted = 'idle';
  let wantedSpeed = 1;
  let removed = false;

  const api = {
    object,
    /** Out of the game: the animations no longer need updating. */
    remove() { object.removeFromParent(); removed = true; if (mixer) mixers.delete(mixer); },
    /** Play an animation (figures only); cross-fades from the previous one. */
    play(clip, { once = false } = {}) {
      wanted = clip;
      const action = actions[clip];
      if (!action || action === current) return;
      action.reset();
      action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = once;
      action.play();
      if (current) current.crossFadeTo(action, 0.2, false);
      current = action;
    },
    /** Playback speed of the animations (1 = normal). */
    speed(s) {
      wantedSpeed = s;
      if (mixer) mixer.timeScale = s;
    },
    loaded: false,
    /** Does this model have this animation? (known only after loading) */
    has: (clip) => clip in actions,
    /** A bone from the skeleton (e.g. 'RightHand'), or null while the model is not loaded. */
    bone: (boneName) => (api.loaded ? object.getObjectByName(boneName) ?? null : null),
  };

  const info = list[name];
  if (info) {
    load(info.file).then((gltf) => {
      const scene = skeletonClone(gltf.scene);
      scene.scale.setScalar(height);
      scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      onLoad?.(scene);
      object.remove(placeholder);
      object.add(scene);
      api.loaded = true;
      if (gltf.animations.length) {
        mixer = new THREE.AnimationMixer(scene);
        mixer.timeScale = wantedSpeed;
        if (!removed) mixers.add(mixer);
        actions = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
        api.play(wanted in actions ? wanted : gltf.animations[0].name);
      }
    });
  }
  return api;
}

/** Call this in the game loop, for the animations. */
export function updateModels(dt) {
  for (const m of mixers) m.update(dt);
}

function load(file) {
  if (!cache.has(file)) cache.set(file, loader.loadAsync(file));
  return cache.get(file);
}
