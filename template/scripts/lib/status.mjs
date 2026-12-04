// Progress of the Gemini/Meshy scripts in assets/status.json; the workshop shows it (via /progress.json).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const FILE = 'assets/status.json';

function read() {
  try {
    return JSON.parse(readFileSync(FILE, 'utf8'));
  } catch {
    return {};
  }
}

/** Sets the progress of one thing: status(name, 'Meshy is making the model', 40). With text null it disappears. */
export function status(name, text, percent = null) {
  if (!existsSync('assets')) mkdirSync('assets', { recursive: true });
  const all = read();
  if (text === null) delete all[name];
  else all[name] = { text, percent, since: Date.now() };
  writeFileSync(FILE, JSON.stringify(all, null, 2));
}
