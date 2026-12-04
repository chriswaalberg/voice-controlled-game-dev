// The base for a good-looking 3D world: renderer, camera, sun with soft shadows, sky and tone mapping.
//
//   import { createBase } from './base.js';
//   const { scene, camera, renderer, sun, start } = createBase();
//   start((dt, time) => { ... });   // the game loop; renders by itself
//   start(update, draw);            // ... or draws with draw() itself (e.g. split screen)
//
// The sun follows `sun.follow` (an Object3D, e.g. the player), so shadows stay sharp everywhere.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONFIG } from './config.js';

export function createBase({ sky = '#8fc8ff', ground = '#5a8f3c', fog = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, CONFIG.view.sharpness));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sky);
  if (fog) scene.fog = new THREE.Fog(sky, 40, 140);
  // Soft environment reflections, so Meshy's PBR materials look good.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);
  camera.position.set(0, 6, 12);
  camera.lookAt(0, 1, 0);

  scene.add(new THREE.HemisphereLight(sky, ground, 1.0));
  const sun = new THREE.DirectionalLight('#fff3e0', 2.6);
  sun.position.set(12, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 80 });
  sun.follow = null;
  const sunOffset = sun.position.clone();
  scene.add(sun, sun.target);

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  const clock = new THREE.Clock();
  function start(update, draw = null) {
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      update?.(dt, clock.elapsedTime);
      if (draw) return draw();
      if (sun.follow) {
        sun.target.position.copy(sun.follow.position);
        sun.position.copy(sun.follow.position).add(sunOffset);
      }
      renderer.render(scene, camera);
    });
  }

  return { scene, camera, renderer, sun, start };
}
