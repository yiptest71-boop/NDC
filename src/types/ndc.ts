export type DeviceCategory =
  | 'esp32'
  | 'ledController'
  | 'audioDevice'
  | 'networkDevice'
  | 'customIntegration';

export type ConnectionStatus =
  | 'connected'
  | 'connecting'
  | 'disconnected'
  | 'connectionFailed'
  | 'unsupportedFirmware'
  | 'deviceUnavailable';

export type LightingEffect = 'solid' | 'breathing' | 'colour_cycle' | 'chaser';
export type LightingScene = 'focus' | 'relax' | 'movie';
export type ThemeModePref = 'dark' | 'light';

export type NavSection =
  | 'dashboard'
  | 'lighting'
  | 'audio'
  | 'devices'
  | 'dock'
  | 'settings';

export interface ManagedDevice {
  id: string;
  name: string;
  category: DeviceCategory;
  host: string;
  port: number;
  basePath?: string; // e.g., '/api/virtual-esp32' for local sandbox, empty for standard '/api'
  isSimulated?: boolean;
  firmwareVersion?: string;
  lastSeenAt?: string;
}

export interface Esp32LedTelemetry {
  power: boolean;
  r: number;
  g: number;
  b: number;
  brightness: number;
  effect: LightingEffect;
  speed: number;
  scene?: LightingScene | null;
}

export interface Esp32HardwareAvailability {
  oled: boolean | null;
  encoder: boolean | null;
  touch: boolean | null;
  ledStrip: boolean | null;
}

export interface Esp32StatusPayload {
  connected: boolean;
  device: string;
  firmware: string;
  ip: string;
  uptime: number;
  led: Esp32LedTelemetry;
  hardware: Esp32HardwareAvailability;
}

export interface SavedColorPreset {
  id: string;
  name: string;
  r: number;
  g: number;
  b: number;
}

export interface CustomScene {
  id: string;
  name: string;
  r: number;
  g: number;
  b: number;
  brightness: number;
  effect: LightingEffect;
}

export type AudioIntegrationType =
  | 'androidLocal'
  | 'bluetoothProfile'
  | 'windowsCompanion'
  | 'networkAudio';

export type AudioCapability =
  | 'volume'
  | 'mute'
  | 'outputSwitch'
  | 'routeStatus'
  | 'connectionState';

export interface AudioTargetDevice {
  id: string;
  name: string;
  integrationType: AudioIntegrationType;
  endpointHost?: string;
  endpointPort?: number;
  isConnected: boolean;
  lastConnectionState: string;
  volume: number;
  muted: boolean;
}

export interface AppSettings {
  theme: ThemeModePref;
  autoReconnectOnLaunch: boolean;
  hapticFeedback: boolean;
  requestTimeoutMs: number;
  retryCount: number;
}

export interface HardwarePinSpec {
  component: string;
  signal: string;
  gpio: number;
  notes: string;
}
