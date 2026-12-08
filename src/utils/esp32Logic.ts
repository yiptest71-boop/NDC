import type {
  AudioCapability,
  AudioIntegrationType,
  ConnectionStatus,
  DeviceCategory,
  Esp32StatusPayload,
  LightingEffect,
  LightingScene,
} from '../types/ndc';

const IPV4_REGEX =
  /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

const HOSTNAME_REGEX =
  /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export function validateHost(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Enter an IP address or local hostname (e.g. 192.168.4.1)';
  }
  if (trimmed.includes('://') || trimmed.includes('/')) {
    return 'Enter host only without http:// or path';
  }
  if (/^[\d.]+$/.test(trimmed)) {
    return IPV4_REGEX.test(trimmed) ? null : 'Invalid IPv4 address';
  }
  if (HOSTNAME_REGEX.test(trimmed)) {
    return null;
  }
  return 'Invalid IPv4 address or hostname';
}

export function validatePort(value: string | number): string | null {
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isInteger(num) || num < 1 || num > 65535) {
    return 'Port must be an integer between 1 and 65535';
  }
  return null;
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.min(max, Math.max(min, Math.round(value)));
  }
  return fallback;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toPart = (n: number) => clampInt(n, 0, 255, 0).toString(16).padStart(2, '0');
  return `#${toPart(r)}${toPart(g)}${toPart(b)}`.toUpperCase();
}

export function parseHexColor(input: string): { r: number; g: number; b: number } | null {
  let cleaned = input.trim().toUpperCase();
  if (cleaned.startsWith('#')) cleaned = cleaned.slice(1);
  if (!/^[0-9A-F]{6}$/.test(cleaned)) return null;
  return {
    r: parseInt(cleaned.slice(0, 2), 16),
    g: parseInt(cleaned.slice(2, 4), 16),
    b: parseInt(cleaned.slice(4, 6), 16),
  };
}

export function parseEffect(value: unknown): LightingEffect {
  if (
    value === 'solid' ||
    value === 'breathing' ||
    value === 'colour_cycle' ||
    value === 'chaser'
  ) {
    return value;
  }
  return 'solid';
}

export function parseScene(value: unknown): LightingScene | null {
  if (value === 'focus' || value === 'relax' || value === 'movie') {
    return value;
  }
  return null;
}

export function parseEsp32Status(raw: unknown): Esp32StatusPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (!('device' in obj) && !('connected' in obj)) {
    return null;
  }

  const ledRaw =
    obj.led && typeof obj.led === 'object' && !Array.isArray(obj.led)
      ? (obj.led as Record<string, unknown>)
      : {};
  const hwRaw =
    obj.hardware && typeof obj.hardware === 'object' && !Array.isArray(obj.hardware)
      ? (obj.hardware as Record<string, unknown>)
      : {};

  return {
    connected: typeof obj.connected === 'boolean' ? obj.connected : true,
    device: typeof obj.device === 'string' && obj.device.trim() ? obj.device : 'NEXUS',
    firmware:
      typeof obj.firmware === 'string' && obj.firmware.trim() ? obj.firmware : 'unknown',
    ip: typeof obj.ip === 'string' && obj.ip.trim() ? obj.ip : '192.168.4.1',
    uptime: clampInt(obj.uptime, 0, Number.MAX_SAFE_INTEGER, 0),
    led: {
      power: typeof ledRaw.power === 'boolean' ? ledRaw.power : false,
      r: clampInt(ledRaw.r, 0, 255, 138),
      g: clampInt(ledRaw.g, 0, 255, 175),
      b: clampInt(ledRaw.b, 0, 255, 200),
      brightness: clampInt(ledRaw.brightness, 0, 100, 65),
      effect: parseEffect(ledRaw.effect),
      speed: clampInt(ledRaw.speed, 1, 100, 50),
      scene: parseScene(ledRaw.scene),
    },
    hardware: {
      oled: typeof hwRaw.oled === 'boolean' ? hwRaw.oled : null,
      encoder: typeof hwRaw.encoder === 'boolean' ? hwRaw.encoder : null,
      touch: typeof hwRaw.touch === 'boolean' ? hwRaw.touch : null,
      ledStrip: typeof hwRaw.ledStrip === 'boolean' ? hwRaw.ledStrip : null,
    },
  };
}

export function buildDeviceEndpointUrl(
  host: string,
  port: number,
  apiPath: string,
  basePath?: string
): string {
  if (basePath && basePath.startsWith('/')) {
    return `${basePath}${apiPath}`;
  }
  const cleanHost = host.trim();
  const portSuffix = port === 80 ? '' : `:${port}`;
  return `http://${cleanHost}${portSuffix}/api${apiPath}`;
}

export function formatUptime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${h}h ${m}m ${s}s`;
}

export const CONNECTION_STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: 'Connected',
  connecting: 'Connecting',
  disconnected: 'Disconnected',
  connectionFailed: 'Connection failed',
  unsupportedFirmware: 'Unsupported firmware',
  deviceUnavailable: 'Device unavailable',
};

export const DEVICE_CATEGORY_LABELS: Record<DeviceCategory, string> = {
  esp32: 'ESP32 Dock',
  ledController: 'LED Controller',
  audioDevice: 'Audio Device',
  networkDevice: 'Network Device',
  customIntegration: 'Custom Integration',
};

export const AUDIO_INTEGRATION_LABELS: Record<AudioIntegrationType, string> = {
  androidLocal: 'Android Audio Session',
  bluetoothProfile: 'Bluetooth Audio (HFP/A2DP)',
  windowsCompanion: 'Windows Companion Service',
  networkAudio: 'Network Audio Endpoint',
};

export const AUDIO_CAPABILITIES_BY_TYPE: Record<
  AudioIntegrationType,
  AudioCapability[]
> = {
  androidLocal: ['routeStatus'],
  bluetoothProfile: ['connectionState'],
  windowsCompanion: ['volume', 'mute', 'outputSwitch'],
  networkAudio: ['volume', 'mute'],
};

export const AUDIO_CAPABILITY_LABELS: Record<AudioCapability, string> = {
  volume: 'Master Volume',
  mute: 'Mute Toggle',
  outputSwitch: 'Output Device Switch',
  routeStatus: 'OS Route Inspection',
  connectionState: 'Link Status Only',
};

export const SCENE_PRESETS: Array<{
  id: LightingScene;
  label: string;
  description: string;
  r: number;
  g: number;
  b: number;
  brightness: number;
}> = [
  {
    id: 'focus',
    label: 'Focus',
    description: 'Cool neutral slate illumination at 75% output',
    r: 138,
    g: 175,
    b: 200,
    brightness: 75,
  },
  {
    id: 'relax',
    label: 'Relax',
    description: 'Warm low-glare tungsten tone at 50% output',
    r: 214,
    g: 152,
    b: 92,
    brightness: 50,
  },
  {
    id: 'movie',
    label: 'Movie',
    description: 'Subdued deep blue ambient bias at 30% output',
    r: 72,
    g: 102,
    b: 160,
    brightness: 30,
  },
];

export const NEXUS_HARDWARE_PINS = [
  {
    component: '0.96" SSD1306 I2C OLED',
    signal: 'OLED SDA',
    gpio: 21,
    notes: 'Default ESP32 I2C data line',
  },
  {
    component: '0.96" SSD1306 I2C OLED',
    signal: 'OLED SCL',
    gpio: 22,
    notes: 'Default ESP32 I2C clock line',
  },
  {
    component: 'WS2812B LED Strip',
    signal: 'DATA OUT',
    gpio: 23,
    notes: '330 Ohm series resistor recommended',
  },
  {
    component: 'Rotary Encoder',
    signal: 'CLK',
    gpio: 18,
    notes: 'Quadrature clock input',
  },
  {
    component: 'Rotary Encoder',
    signal: 'DT',
    gpio: 19,
    notes: 'Quadrature direction input',
  },
  {
    component: 'Rotary Encoder',
    signal: 'SW',
    gpio: 33,
    notes: 'Push-button switch with internal pull-up',
  },
  {
    component: 'Capacitive Touch 1',
    signal: 'TOUCH_1',
    gpio: 25,
    notes: 'Configurable dock trigger',
  },
  {
    component: 'Capacitive Touch 2',
    signal: 'TOUCH_2',
    gpio: 26,
    notes: 'Configurable dock trigger',
  },
  {
    component: 'Capacitive Touch 3',
    signal: 'TOUCH_3',
    gpio: 27,
    notes: 'Configurable dock trigger',
  },
  {
    component: 'Capacitive Touch 4',
    signal: 'TOUCH_4',
    gpio: 32,
    notes: 'Configurable dock trigger',
  },
] as const;
