// What the workshop (http://localhost:5173/) shows. Write this file; the workshop refreshes by itself.
// Kinds (src/workshop.js; something new to show = a new kind there, never a page of its own):
//   { kind: 'idle', text? }                    rest screen: big text + the latest wishes (commit messages)
//   { kind: 'choice', question, options: [{ title, image }] }        choice sheet with numbered images
//   { kind: 'choice', question, options: [{ title, make(group, scene, THREE), update?(dt, group) }] }
//                                              choice sheet with live 3D previews (colours, sky, effects)
//   { kind: 'model', name, text? }             a model from src/models.json, rotating, playing all its animations
//   { kind: 'model', names: [..], text? }      several models side by side
//   { kind: 'measure', text? }                 key tester: shows every key press (also in window.keys)
// scripts/lib/screen.mjs keeps this comment and replaces only the object below.
export const screen = { kind: 'idle' };
