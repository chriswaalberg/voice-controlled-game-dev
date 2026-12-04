import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';

const json = (res, data) => {
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(typeof data === 'string' ? data : JSON.stringify(data));
};

// /progress.json = progress of Gemini/Meshy (assets/status.json, written by scripts/lib/status.mjs), fresh from
// disk every time. That way the workshop shows how far a model is, without the game reloading all the time.
const progress = {
  name: 'progress',
  configureServer(server) {
    server.middlewares.use('/progress.json', (req, res) => {
      let body = '{}';
      try { body = readFileSync(resolve(__dirname, 'assets/status.json'), 'utf8'); } catch {}
      json(res, body);
    });
  },
};

// /status?s=listening|building|done|away sets what Claude is doing (Hammerspoon and the hooks call this);
// /status.json reads it. The workshop shows it at the bottom.
let state = { s: 'away', t: 0 };
const statusPlugin = {
  name: 'status',
  configureServer(server) {
    // Registered before /status: connect also matches '/status.json' for the route '/status'.
    server.middlewares.use('/status.json', (req, res) => json(res, state));
    server.middlewares.use('/status', (req, res) => {
      const s = new URL(req.url, 'http://x').searchParams.get('s');
      if (['listening', 'building', 'done', 'away'].includes(s)) state = { s, t: Date.now() };
      res.end('ok');
    });
    // The latest wishes (commit messages) for the workshop's idle screen.
    server.middlewares.use('/recent.json', (req, res) => {
      let wishes = [];
      try {
        wishes = execFileSync('git', ['log', '-8', '--format=%s'], { cwd: __dirname, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
      } catch {}
      json(res, wishes);
    });
    // The game address for the second laptop (the IP address in the home network can change).
    server.middlewares.use('/address.json', (req, res) => {
      const ip = Object.values(networkInterfaces()).flat()
        .find((a) => a && a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254'))?.address;
      const port = server.config.server.port ?? 5173;
      json(res, { game: ip ? `http://${ip}:${port}/game` : null });
    });
  },
};

export default defineConfig({
  plugins: [progress, statusPlugin],
  server: {
    host: true,      // reachable from the second laptop in your home network
    port: 5173,
    strictPort: true,
    watch: { ignored: ['**/assets/**'] },
  },
  build: {
    rollupOptions: {
      input: {
        workshop: resolve(__dirname, 'index.html'),
        game: resolve(__dirname, 'game.html'),
      },
    },
  },
});
