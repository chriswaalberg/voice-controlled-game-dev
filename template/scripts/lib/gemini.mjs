// One image from Gemini (gemini-3-pro-image), in the art style from style.txt.
// Roughly $0.15 per image.
import { existsSync, readFileSync } from 'node:fs';
import './env.mjs';

const MODEL = 'gemini-3-pro-image';
const API = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export const style = () => (existsSync('style.txt') ? readFileSync('style.txt', 'utf8').trim() : '');

// A figure (human, robot, knight...) is rigged and animated later: A-pose, empty fists, whole body.
// Fists, because Meshy sometimes adds a finger to spread fingers; an object in the hand gets thrown away by Meshy.
const FIGURE =
  'Single character, full body from head to feet, centered. Pose: a clean A-pose, arms at a clear 45 degrees, ' +
  "hands well outside the hips with a gap of at least a forearm's width, both hands empty loose fists, " +
  'nothing in or sticking out of the hands.';
// A beast gets Meshy's quadruped skeleton: exactly four legs, clearly apart from each other and from the body.
const BEAST =
  'Single creature with exactly FOUR legs (no more), full body completely in frame, ' +
  'standing neutrally on all four legs, legs straight down and clearly separated from each other and from the body, mouth closed, tail (if any) straight back.';
// Everything else (vehicle, building, object, monster without a body plan): one thing, completely in frame.
const THING = 'A single subject, completely in frame, centered, nothing else in the image.';
const SHEET =
  'Plain flat light grey background, no ground shadow, no scenery, no text, even soft studio lighting, ' +
  'clean readable shapes that will be turned into a 3D game model.';

/** The fixed requirements for an image that converts well to 3D. kind = figure | beast | thing. */
export const sheet = (kind) => `${kind === 'figure' ? FIGURE : kind === 'beast' ? BEAST : THING}\n${SHEET}\nArt style: ${style()}`;

export const FRONT = 'View (important): seen from the FRONT, facing the viewer.';

/** A PNG as part of the request. */
export const imagePart = (file) => ({ inlineData: { mimeType: 'image/png', data: readFileSync(file).toString('base64') } });

/** Sends the parts (images and text) and returns the image as a Buffer. */
export async function geminiImage(parts, label = 'gemini', aspectRatio = '3:4') {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is missing (put it in .env or ~/.config/voice-controlled-game-dev/.env)');
  for (let attempt = 1; ; attempt++) {
    const t0 = Date.now();
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio, imageSize: '2K' } },
      }),
    });
    if (!res.ok) throw new Error(`${label}: HTTP ${res.status} ${await res.text()}`);
    const json = await res.json();
    const img = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
    if (img) {
      console.log(`${label}: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      return Buffer.from(img.inlineData.data, 'base64');
    }
    if (attempt >= 2) throw new Error(`${label}: no image in the response ${JSON.stringify(json).slice(0, 500)}`);
    console.log(`${label}: no image (${json.candidates?.[0]?.finishReason}), one more try`);
  }
}
