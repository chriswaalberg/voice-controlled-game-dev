// Sets what the workshop shows (workshop/screen.js); the workshop refreshes by itself.
//   setScreen({ kind: 'choice', question, options })   see workshop/screen.js for all kinds
// The comment block at the top of workshop/screen.js is kept; only the `screen` object is replaced.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'workshop/screen.js';
const HEADER = readFileSync(FILE, 'utf8').split('export const screen')[0];

export function setScreen(screen) {
  writeFileSync(FILE, `${HEADER}export const screen = ${JSON.stringify(screen, null, 2)};\n`);
}

/** The current screen as text (to check whether it is still ours). */
export const readScreen = () => readFileSync(FILE, 'utf8');
