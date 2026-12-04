// Meshy GLB → light GLB for the game (gltf-transform).
// Always: 1 metre tall, feet at y=0, centred, textures to WebP, meshopt compression
// (the loader in src/models.js already has the MeshoptDecoder).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

export async function io() {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
}

function wrap(doc, name, min, max) {
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  const k = 1 / (max[1] - min[1]);
  const root = doc
    .createNode(`${name}_root`)
    .setScale([k, k, k])
    .setTranslation([-((min[0] + max[0]) / 2) * k, -min[1] * k, -((min[2] + max[2]) / 2) * k]);
  for (const child of scene.listChildren()) {
    scene.removeChild(child);
    root.addChild(child);
  }
  scene.addChild(root);
}

async function finish(gltf, doc, out, tex) {
  await doc.transform(
    dedup(),
    prune(),
    resample(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex] }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  await gltf.write(out, doc);
  console.log(`optimized: ${out} (${(statSync(out).size / 1e6).toFixed(1)} MB)`);
}

/** A model without a skeleton (vehicle, building, object). */
export async function optimizeStatic(name, rawGlb, out, tex = 1024) {
  const gltf = await io();
  const doc = await gltf.read(rawGlb);
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  const { min, max } = getBounds(scene);
  wrap(doc, name, min, max);
  await finish(gltf, doc, out, tex);
}

/**
 * A rigged figure: animations from riggedGlb, the full PBR material from rigOnlyGlb (Meshy's animation file
 * loses it), root motion removed, clips renamed to the labels (same order as requested).
 * Returns the clip names.
 */
export async function optimizeFigure(name, riggedGlb, rigOnlyGlb, out, labels, tex = 1024) {
  const gltf = await io();
  const doc = await gltf.read(riggedGlb);
  const pbr = await gltf.read(rigOnlyGlb);

  // 1. Material back (same rig task, so the same mesh and UVs).
  const [prim] = doc.getRoot().listMeshes()[0].listPrimitives();
  const [pbrPrim] = pbr.getRoot().listMeshes()[0].listPrimitives();
  if (prim.getAttribute('POSITION').getCount() === pbrPrim.getAttribute('POSITION').getCount()) {
    const src = pbrPrim.getMaterial();
    const copy = (t) => (t ? doc.createTexture(t.getName()).setImage(t.getImage()).setMimeType(t.getMimeType()) : null);
    prim
      .getMaterial()
      .setBaseColorTexture(copy(src.getBaseColorTexture()))
      .setNormalTexture(copy(src.getNormalTexture()))
      .setMetallicRoughnessTexture(copy(src.getMetallicRoughnessTexture()))
      .setBaseColorFactor(src.getBaseColorFactor())
      .setMetallicFactor(src.getMetallicFactor())
      .setRoughnessFactor(src.getRoughnessFactor());
  } else {
    console.log('note: mesh of rig and animations differs, material not copied');
  }

  // 1b. Rigid objects (staff, lantern): Meshy sometimes attaches them half to a leg or arm, then they bend like rubber.
  // assets/<name>/rigid.json = [{ bone: 'RightHand', min: [x, y, z], max: [x, y, z] }] in rest-pose coordinates:
  // every vertex inside that box is then bound 100% to that one bone.
  const rigidFile = `assets/${name}/rigid.json`;
  if (existsSync(rigidFile)) {
    const joints = doc.getRoot().listSkins()[0].listJoints().map((j) => j.getName());
    const pos = prim.getAttribute('POSITION'), jo = prim.getAttribute('JOINTS_0'), we = prim.getAttribute('WEIGHTS_0');
    const p = [0, 0, 0];
    for (const { bone, min, max } of JSON.parse(readFileSync(rigidFile, 'utf8'))) {
      const b = joints.indexOf(bone);
      if (b < 0) throw new Error(`rigid.json: bone ${bone} does not exist`);
      let n = 0;
      for (let i = 0; i < pos.getCount(); i++) {
        pos.getElement(i, p);
        if (p.every((v, a) => v >= min[a] && v <= max[a])) {
          jo.setElement(i, [b, 0, 0, 0]);
          we.setElement(i, [1, 0, 0, 0]);
          n++;
        }
      }
      console.log(`rigid: ${n} vertices bound to ${bone}`);
    }
  }

  // 2. Remove root motion: x and z of Hips fixed (quadrupeds: root and hips), the game moves the figure itself.
  for (const hips of doc.getRoot().listNodes().filter((n) => ['Hips', 'hips', 'root'].includes(n.getName()))) {
    const [hx, , hz] = hips.getTranslation();
    for (const anim of doc.getRoot().listAnimations()) {
      for (const ch of anim.listChannels()) {
        if (ch.getTargetNode() !== hips || ch.getTargetPath() !== 'translation') continue;
        const output = ch.getSampler().getOutput();
        const v = output.getArray().slice();
        for (let i = 0; i < v.length; i += 3) {
          v[i] = hx;
          v[i + 2] = hz;
        }
        output.setArray(v);
      }
    }
  }

  // 3. Rename clips to our labels (idle, walk, ...), if the count matches.
  const anims = doc.getRoot().listAnimations();
  if (anims.length === labels.length) anims.forEach((a, i) => a.setName(labels[i]));
  else console.log(`note: ${anims.length} clips, ${labels.length} labels; names stay: ${anims.map((a) => a.getName()).join(', ')}`);

  // 4. Measure the height in the rest pose: world = bone matrix × inverse bind matrix × vertex.
  const positions = prim.getAttribute('POSITION');
  const skin = doc.getRoot().listNodes().find((n) => n.getMesh() && n.getSkin()).getSkin();
  const joint = skin.listJoints()[0];
  const ibm = skin.getInverseBindMatrices().getElement(0, new Array(16));
  const mul = (a, b) => {
    const r = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) r[c * 4 + row] += a[i * 4 + row] * b[c * 4 + i];
    return r;
  };
  const wm = mul(joint.getWorldMatrix(), ibm);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const p = [0, 0, 0];
  for (let i = 0; i < positions.getCount(); i++) {
    positions.getElement(i, p);
    const w = [0, 1, 2].map((r) => wm[r] * p[0] + wm[4 + r] * p[1] + wm[8 + r] * p[2] + wm[12 + r]);
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], w[a]);
      max[a] = Math.max(max[a], w[a]);
    }
  }
  wrap(doc, name, min, max);
  await finish(gltf, doc, out, tex);
  return doc.getRoot().listAnimations().map((a) => a.getName());
}
