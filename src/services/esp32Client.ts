import type {
  ConnectionStatus,
  Esp32StatusPayload,
  LightingEffect,
  LightingScene,
  ManagedDevice,
} from '../types/ndc';
import { buildDeviceEndpointUrl, parseEsp32Status } from '../utils/esp32Logic';

export interface Esp32CallResult<T> {
  ok: boolean;
  status: ConnectionStatus;
  data?: T;
  error?: string;
  latencyMs?: number;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function probeEsp32Status(
  device: Pick<ManagedDevice, 'host' | 'port' | 'basePath'>,
  timeoutMs: number,
  retries: number
): Promise<Esp32CallResult<Esp32StatusPayload>> {
  const url = buildDeviceEndpointUrl(device.host, device.port, '/status', device.basePath);
  const started = performance.now();

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetchWithTimeout(url, { method: 'GET' }, timeoutMs);
      const latencyMs = Math.round(performance.now() - started);

      if (response.status === 404 || response.status === 501) {
        return {
          ok: false,
          status: 'unsupportedFirmware',
          error: `Endpoint /api/status returned HTTP ${response.status}.`,
          latencyMs,
        };
      }

      if (!response.ok) {
        if (attempt === retries) {
          return {
            ok: false,
            status: 'connectionFailed',
            error: `HTTP ${response.status} from ${url}`,
            latencyMs,
          };
        }
        continue;
      }

      let raw: unknown;
      try {
        raw = await response.json();
      } catch {
        return {
          ok: false,
          status: 'unsupportedFirmware',
          error: 'Controller returned malformed JSON.',
          latencyMs,
        };
      }

      const parsed = parseEsp32Status(raw);
      if (!parsed) {
        return {
          ok: false,
          status: 'unsupportedFirmware',
          error: 'JSON response missing required "device" or "connected" fields.',
          latencyMs,
        };
      }

      return {
        ok: true,
        status: parsed.connected ? 'connected' : 'deviceUnavailable',
        data: parsed,
        latencyMs,
      };
    } catch (err) {
      if (attempt === retries) {
        const isTimeout = err instanceof DOMException && err.name === 'AbortError';
        return {
          ok: false,
          status: isTimeout ? 'deviceUnavailable' : 'connectionFailed',
          error: isTimeout
            ? `Connection timed out after ${timeoutMs}ms (${url}).`
            : `Cannot reach ${url}. Verify local network/AP and CORS.`,
        };
      }
      await new Promise((r) => window.setTimeout(r, 200 * (attempt + 1)));
    }
  }

  return {
    ok: false,
    status: 'connectionFailed',
    error: 'Connection failed after retries.',
  };
}

async function postEsp32Command(
  device: Pick<ManagedDevice, 'host' | 'port' | 'basePath'>,
  apiPath: string,
  payload: Record<string, unknown>,
  timeoutMs: number
): Promise<Esp32CallResult<void>> {
  const url = buildDeviceEndpointUrl(device.host, device.port, apiPath, device.basePath);
  const started = performance.now();

  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      timeoutMs
    );
    const latencyMs = Math.round(performance.now() - started);

    if (response.status === 404 || response.status === 501) {
      return {
        ok: false,
        status: 'unsupportedFirmware',
        error: `Endpoint ${apiPath} is not supported by firmware.`,
        latencyMs,
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 'connectionFailed',
        error: `Command rejected with HTTP ${response.status}.`,
        latencyMs,
      };
    }

    return { ok: true, status: 'connected', latencyMs };
  } catch (err) {
    const isTimeout = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      status: isTimeout ? 'deviceUnavailable' : 'connectionFailed',
      error: isTimeout
        ? `Command timed out after ${timeoutMs}ms.`
        : 'Device disconnected during command.',
    };
  }
}

export function sendLedCommand(
  device: Pick<ManagedDevice, 'host' | 'port' | 'basePath'>,
  payload: { power: boolean; r: number; g: number; b: number; brightness: number },
  timeoutMs: number
) {
  return postEsp32Command(device, '/led', payload, timeoutMs);
}

export function sendEffectCommand(
  device: Pick<ManagedDevice, 'host' | 'port' | 'basePath'>,
  payload: { effect: LightingEffect; speed?: number },
  timeoutMs: number
) {
  return postEsp32Command(device, '/effect', payload, timeoutMs);
}

export function sendSceneCommand(
  device: Pick<ManagedDevice, 'host' | 'port' | 'basePath'>,
  scene: LightingScene,
  timeoutMs: number
) {
  return postEsp32Command(device, '/scene', { scene }, timeoutMs);
}

export function sendHardwareTestCommand(
  device: Pick<ManagedDevice, 'host' | 'port' | 'basePath'>,
  component: string,
  timeoutMs: number
) {
  return postEsp32Command(device, '/hardware/test', { component }, timeoutMs);
}
