// The game starts here. Still empty: tell Claude what kind of game you want to make.
// For now: sky, sun with soft shadows, a ground and the game loop. Give every part (world, player, enemies, ...)
// its own file in src/. Use src/models.js for Meshy models; see CLAUDE.md.
import * as THREE from 'three';
import { createBase } from './base.js';
import { input } from './input.js';
import { updateModels } from './models.js';

const { scene, start } = createBase();

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(60, 64),
  new THREE.MeshStandardMaterial({ color: '#5a8f3c', roughness: 0.95 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

start((dt) => {
  input.update();
  updateModels(dt);
});
