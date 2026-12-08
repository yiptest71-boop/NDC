import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const FLUTTER_ROOT = path.resolve(process.cwd(), 'flutter_app');

interface VirtualDockState {
  bootTime: number;
  device: string;
  firmware: string;
  ip: string;
  led: {
    power: boolean;
    r: number;
    g: number;
    b: number;
    brightness: number;
    effect: string;
    speed: number;
    scene: string | null;
  };
  hardware: {
    oled: boolean;
    encoder: boolean;
    touch: boolean;
    ledStrip: boolean;
  };
  lastHardwareTest: {
    component: string;
    at: string;
  } | null;
}

const virtualDock: VirtualDockState = {
  bootTime: Date.now(),
  device: 'NEXUS-VIRTUAL-DOCK',
  firmware: '1.0.0-sim',
  ip: '127.0.0.1',
  led: {
    power: true,
    r: 138,
    g: 175,
    b: 200,
    brightness: 65,
    effect: 'solid',
    speed: 50,
    scene: null,
  },
  hardware: {
    oled: true,
    encoder: true,
    touch: true,
    ledStrip: true,
  },
  lastHardwareTest: null,
};

function collectFiles(dir: string, base: string): Array<{ path: string; size: number; content: string }> {
  const results: Array<{ path: string; size: number; content: string }> = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, base));
    } else if (entry.isFile()) {
      const stat = fs.statSync(full);
      const content = fs.readFileSync(full, 'utf-8');
      results.push({ path: rel, size: stat.size, content });
    }
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Virtual ESP32 Dock Simulation endpoints (explicitly separate from physical hardware)
  app.get('/api/virtual-esp32/status', (_req, res) => {
    const uptime = Math.floor((Date.now() - virtualDock.bootTime) / 1000);
    res.json({
      connected: true,
      device: virtualDock.device,
      firmware: virtualDock.firmware,
      ip: virtualDock.ip,
      uptime,
      led: virtualDock.led,
      hardware: virtualDock.hardware,
    });
  });

  app.post('/api/virtual-esp32/led', (req, res) => {
    const body = req.body ?? {};
    if (typeof body.power === 'boolean') virtualDock.led.power = body.power;
    if (typeof body.r === 'number') virtualDock.led.r = Math.max(0, Math.min(255, Math.round(body.r)));
    if (typeof body.g === 'number') virtualDock.led.g = Math.max(0, Math.min(255, Math.round(body.g)));
    if (typeof body.b === 'number') virtualDock.led.b = Math.max(0, Math.min(255, Math.round(body.b)));
    if (typeof body.brightness === 'number') {
      virtualDock.led.brightness = Math.max(0, Math.min(100, Math.round(body.brightness)));
    }
    virtualDock.led.scene = null;
    res.json({ ok: true, led: virtualDock.led });
  });

  app.post('/api/virtual-esp32/effect', (req, res) => {
    const body = req.body ?? {};
    const allowed = ['solid', 'breathing', 'colour_cycle', 'chaser'];
    if (typeof body.effect !== 'string' || !allowed.includes(body.effect)) {
      res.status(400).json({ error: 'unsupported_effect' });
      return;
    }
    virtualDock.led.effect = body.effect;
    if (typeof body.speed === 'number') {
      virtualDock.led.speed = Math.max(1, Math.min(100, Math.round(body.speed)));
    }
    res.json({ ok: true, effect: virtualDock.led.effect, speed: virtualDock.led.speed });
  });

  app.post('/api/virtual-esp32/scene', (req, res) => {
    const body = req.body ?? {};
    const scene = body.scene;
    if (scene === 'focus') {
      virtualDock.led = { ...virtualDock.led, power: true, r: 138, g: 175, b: 200, brightness: 75, scene: 'focus' };
    } else if (scene === 'relax') {
      virtualDock.led = { ...virtualDock.led, power: true, r: 214, g: 152, b: 92, brightness: 50, scene: 'relax' };
    } else if (scene === 'movie') {
      virtualDock.led = { ...virtualDock.led, power: true, r: 72, g: 102, b: 160, brightness: 30, scene: 'movie' };
    } else {
      res.status(400).json({ error: 'unsupported_scene' });
      return;
    }
    res.json({ ok: true, led: virtualDock.led });
  });

  app.post('/api/virtual-esp32/hardware/test', (req, res) => {
    const component = String(req.body?.component ?? 'unknown');
    virtualDock.lastHardwareTest = {
      component,
      at: new Date().toISOString(),
    };
    res.json({ ok: true, component, testedAt: virtualDock.lastHardwareTest.at });
  });

  // Expose Flutter Android project files for direct inspection in the UI
  app.get('/api/flutter-files', (_req, res) => {
    const files = collectFiles(FLUTTER_ROOT, FLUTTER_ROOT);
    res.json({ root: 'flutter_app', count: files.length, files });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NDC server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
