// Loads the API keys (GEMINI_API_KEY, MESHY_API_KEY, ELEVENLABS_API_KEY): from ./.env if this game has one,
// otherwise from ~/.config/voice-game/.env (shared by every voice game). Variables that are already set stay as they are.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const file = ['.env', join(homedir(), '.config', 'voice-game', '.env')].find((f) => existsSync(f));
if (file) {
  try {
    process.loadEnvFile(file);
  } catch {}
}
