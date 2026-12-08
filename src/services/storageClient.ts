import type {
  AppSettings,
  AudioTargetDevice,
  CustomScene,
  ManagedDevice,
  SavedColorPreset,
} from '../types/ndc';

const KEYS = {
  devices: 'ndc_devices_v1',
  activeDeviceId: 'ndc_active_device_v1',
  settings: 'ndc_settings_v1',
  presets: 'ndc_color_presets_v1',
  customScenes: 'ndc_custom_scenes_v1',
  audioTargets: 'ndc_audio_targets_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  autoReconnectOnLaunch: false,
  hapticFeedback: true,
  requestTimeoutMs: 4500,
  retryCount: 1,
};

export const DEFAULT_COLOR_PRESETS: SavedColorPreset[] = [
  { id: 'preset_steel', name: 'Steel Blue', r: 91, g: 141, b: 239 },
  { id: 'preset_ice', name: 'Ice Slate', r: 138, g: 175, b: 200 },
  { id: 'preset_warm', name: 'Warm Tungsten', r: 224, g: 168, b: 108 },
  { id: 'preset_neutral', name: 'Studio Neutral', r: 230, g: 234, b: 242 },
];

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSavedDevices(): ManagedDevice[] {
  return safeParse<ManagedDevice[]>(localStorage.getItem(KEYS.devices), []);
}

export function saveDevices(devices: ManagedDevice[]): void {
  localStorage.setItem(KEYS.devices, JSON.stringify(devices));
}

export function loadActiveDeviceId(): string | null {
  return localStorage.getItem(KEYS.activeDeviceId);
}

export function saveActiveDeviceId(id: string | null): void {
  if (id === null) {
    localStorage.removeItem(KEYS.activeDeviceId);
  } else {
    localStorage.setItem(KEYS.activeDeviceId, id);
  }
}

export function loadSettings(): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...safeParse<Partial<AppSettings>>(localStorage.getItem(KEYS.settings), {}),
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function loadColorPresets(): SavedColorPreset[] {
  const parsed = safeParse<SavedColorPreset[] | null>(
    localStorage.getItem(KEYS.presets),
    null
  );
  return parsed ?? DEFAULT_COLOR_PRESETS;
}

export function saveColorPresets(presets: SavedColorPreset[]): void {
  localStorage.setItem(KEYS.presets, JSON.stringify(presets));
}

export function loadCustomScenes(): CustomScene[] {
  return safeParse<CustomScene[]>(localStorage.getItem(KEYS.customScenes), []);
}

export function saveCustomScenes(scenes: CustomScene[]): void {
  localStorage.setItem(KEYS.customScenes, JSON.stringify(scenes));
}

export function loadAudioTargets(): AudioTargetDevice[] {
  return safeParse<AudioTargetDevice[]>(localStorage.getItem(KEYS.audioTargets), []);
}

export function saveAudioTargets(targets: AudioTargetDevice[]): void {
  localStorage.setItem(KEYS.audioTargets, JSON.stringify(targets));
}

export function clearAllNdcStorage(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}
