import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Cpu,
  HardDrive,
  LayoutDashboard,
  Lightbulb,
  RefreshCw,
  Sliders,
  Volume2,
} from 'lucide-react';
import type {
  AppSettings,
  AudioTargetDevice,
  ConnectionStatus,
  CustomScene,
  Esp32LedTelemetry,
  Esp32StatusPayload,
  LightingEffect,
  LightingScene,
  ManagedDevice,
  NavSection,
  SavedColorPreset,
} from './types/ndc';
import {
  clearAllNdcStorage,
  DEFAULT_COLOR_PRESETS,
  DEFAULT_SETTINGS,
  loadActiveDeviceId,
  loadAudioTargets,
  loadColorPresets,
  loadCustomScenes,
  loadSavedDevices,
  loadSettings,
  saveActiveDeviceId,
  saveAudioTargets,
  saveColorPresets,
  saveCustomScenes,
  saveDevices,
  saveSettings,
} from './services/storageClient';
import {
  probeEsp32Status,
  sendEffectCommand,
  sendHardwareTestCommand,
  sendLedCommand,
  sendSceneCommand,
} from './services/esp32Client';
import { SCENE_PRESETS } from './utils/esp32Logic';
import { AudioView } from './components/AudioView';
import { DashboardView } from './components/DashboardView';
import { DevicesView } from './components/DevicesView';
import { DockView } from './components/DockView';
import { LightingView } from './components/LightingView';
import { SettingsView } from './components/SettingsView';
import { StatusBadge } from './components/StatusBadge';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Home', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'lighting', label: 'Lighting', mobileLabel: 'Light', icon: Lightbulb },
  { id: 'audio', label: 'Audio', mobileLabel: 'Audio', icon: Volume2 },
  { id: 'devices', label: 'Devices', mobileLabel: 'Devices', icon: HardDrive },
  { id: 'dock', label: 'Dock Control', mobileLabel: 'Dock', icon: Cpu },
  { id: 'settings', label: 'Settings', mobileLabel: 'Settings', icon: Sliders },
];

const INITIAL_LED: Esp32LedTelemetry = {
  power: false,
  r: 138,
  g: 175,
  b: 200,
  brightness: 65,
  effect: 'solid',
  speed: 50,
  scene: null,
};

export default function App() {
  const [section, setSection] = useState<NavSection>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [devices, setDevices] = useState<ManagedDevice[]>(() => loadSavedDevices());
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(() =>
    loadActiveDeviceId()
  );
  const [colorPresets, setColorPresets] = useState<SavedColorPreset[]>(() =>
    loadColorPresets()
  );
  const [customScenes, setCustomScenes] = useState<CustomScene[]>(() =>
    loadCustomScenes()
  );
  const [audioTargets, setAudioTargets] = useState<AudioTargetDevice[]>(() =>
    loadAudioTargets()
  );

  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('disconnected');
  const [dockStatus, setDockStatus] = useState<Esp32StatusPayload | null>(null);
  const [ledState, setLedState] = useState<Esp32LedTelemetry>(INITIAL_LED);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lightingBusy, setLightingBusy] = useState(false);

  const autoConnectRanRef = useRef(false);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const activeDevice =
    devices.find((d) => d.id === activeDeviceId) ?? null;

  const connectToDeviceById = useCallback(
    async (id: string, listOverride?: ManagedDevice[]) => {
      const list = listOverride ?? devices;
      const target = list.find((d) => d.id === id);
      if (!target) return;

      setActiveDeviceId(id);
      saveActiveDeviceId(id);
      setConnectionStatus('connecting');
      setErrorBanner(null);

      const res = await probeEsp32Status(
        target,
        settings.requestTimeoutMs,
        settings.retryCount
      );

      setConnectionStatus(res.status);
      setLatencyMs(res.latencyMs ?? null);

      if (res.ok && res.data) {
        setDockStatus(res.data);
        setLedState(res.data.led);
        const updated = list.map((d) =>
          d.id === id
            ? {
                ...d,
                firmwareVersion: res.data!.firmware,
                lastSeenAt: new Date().toISOString(),
              }
            : d
        );
        setDevices(updated);
        saveDevices(updated);
      } else {
        setDockStatus(null);
        setErrorBanner(res.error ?? 'Failed to connect to controller.');
      }
    },
    [devices, settings.requestTimeoutMs, settings.retryCount]
  );

  // Optional auto-reconnect on launch when explicitly enabled by user
  useEffect(() => {
    if (autoConnectRanRef.current) return;
    autoConnectRanRef.current = true;
    if (settings.autoReconnectOnLaunch && activeDeviceId) {
      void connectToDeviceById(activeDeviceId);
    }
  }, [settings.autoReconnectOnLaunch, activeDeviceId, connectToDeviceById]);

  const handleDisconnect = () => {
    setConnectionStatus('disconnected');
    setDockStatus(null);
    setLatencyMs(null);
    setErrorBanner(null);
  };

  const handleAddDevice = (partial: Omit<ManagedDevice, 'id'>) => {
    const created: ManagedDevice = {
      ...partial,
      id: `dev_${Date.now()}`,
    };
    const next = [...devices, created];
    setDevices(next);
    saveDevices(next);
    if (!activeDeviceId) {
      setActiveDeviceId(created.id);
      saveActiveDeviceId(created.id);
    }
  };

  const handleUpdateDevice = (updated: ManagedDevice) => {
    const next = devices.map((d) => (d.id === updated.id ? updated : d));
    setDevices(next);
    saveDevices(next);
  };

  const handleRemoveDevice = (id: string) => {
    if (activeDeviceId === id) {
      handleDisconnect();
      setActiveDeviceId(null);
      saveActiveDeviceId(null);
    }
    const next = devices.filter((d) => d.id !== id);
    setDevices(next);
    saveDevices(next);
  };

  const handleAddVirtualDock = async () => {
    const existing = devices.find(
      (d) => d.basePath === '/api/virtual-esp32'
    );
    if (existing) {
      await connectToDeviceById(existing.id);
      return;
    }
    const created: ManagedDevice = {
      id: `dev_virtual_${Date.now()}`,
      name: 'NEXUS Virtual ESP32 (Sandbox)',
      category: 'esp32',
      host: '127.0.0.1',
      port: 3000,
      basePath: '/api/virtual-esp32',
      isSimulated: true,
    };
    const next = [...devices, created];
    setDevices(next);
    saveDevices(next);
    await connectToDeviceById(created.id, next);
  };

  const handleUpdateLed = async (
    patch: Partial<{ power: boolean; r: number; g: number; b: number; brightness: number }>
  ) => {
    if (!activeDevice || connectionStatus !== 'connected') {
      setErrorBanner('Connect an ESP32 controller before sending LED updates.');
      return;
    }

    const nextPayload = {
      power: patch.power ?? ledState.power,
      r: patch.r ?? ledState.r,
      g: patch.g ?? ledState.g,
      b: patch.b ?? ledState.b,
      brightness: patch.brightness ?? ledState.brightness,
    };

    setLightingBusy(true);
    setErrorBanner(null);
    const res = await sendLedCommand(
      activeDevice,
      nextPayload,
      settings.requestTimeoutMs
    );
    setLightingBusy(false);

    if (res.ok) {
      setLedState((prev) => ({ ...prev, ...nextPayload, scene: null }));
      setLatencyMs(res.latencyMs ?? null);
    } else {
      setConnectionStatus(res.status);
      setErrorBanner(res.error ?? 'LED update failed.');
    }
  };

  const handleApplyEffect = async (effect: LightingEffect, speed?: number) => {
    if (!activeDevice || connectionStatus !== 'connected') {
      setErrorBanner('Connect an ESP32 controller before sending effect commands.');
      return;
    }
    setLightingBusy(true);
    setErrorBanner(null);
    const res = await sendEffectCommand(
      activeDevice,
      { effect, speed },
      settings.requestTimeoutMs
    );
    setLightingBusy(false);

    if (res.ok) {
      setLedState((prev) => ({
        ...prev,
        effect,
        speed: speed ?? prev.speed,
      }));
      setLatencyMs(res.latencyMs ?? null);
    } else {
      setConnectionStatus(res.status);
      setErrorBanner(res.error ?? 'Effect command failed.');
    }
  };

  const handleApplyScene = async (scene: LightingScene) => {
    if (!activeDevice || connectionStatus !== 'connected') {
      setErrorBanner('Connect an ESP32 controller before applying scenes.');
      return;
    }
    const preset = SCENE_PRESETS.find((s) => s.id === scene);
    setLightingBusy(true);
    setErrorBanner(null);
    const res = await sendSceneCommand(
      activeDevice,
      scene,
      settings.requestTimeoutMs
    );
    setLightingBusy(false);

    if (res.ok && preset) {
      setLedState((prev) => ({
        ...prev,
        power: true,
        r: preset.r,
        g: preset.g,
        b: preset.b,
        brightness: preset.brightness,
        scene,
      }));
      setLatencyMs(res.latencyMs ?? null);
    } else {
      setConnectionStatus(res.status);
      setErrorBanner(res.error ?? 'Scene command failed.');
    }
  };

  const handleTestHardware = async (component: string): Promise<string> => {
    if (!activeDevice || connectionStatus !== 'connected') {
      return 'Controller is disconnected.';
    }
    const res = await sendHardwareTestCommand(
      activeDevice,
      component,
      settings.requestTimeoutMs
    );
    return res.ok
      ? `Test acknowledged by ${component} (${res.latencyMs ?? 0}ms).`
      : `Hardware test failed for ${component}: ${res.error}`;
  };

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-[#111827] dark:bg-[#0B0E14] dark:text-[#E6EAF2] transition-colors">
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] md:flex"
      >
        <div className="flex h-16 items-center border-b border-slate-200 dark:border-[#263042] px-5">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-[#E6EAF2]">
            NDC
          </span>
          <span className="ml-2.5 text-xs text-slate-500 dark:text-slate-400">
            Nexus Dock Control
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#5B8DEF]/15 text-[#3E68BA] dark:text-[#8FB2F8]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#19202D]'
                }`}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 dark:border-[#263042] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeDevice ? activeDevice.name : 'No active controller'}
          </p>
          <div className="mt-1.5">
            <StatusBadge status={connectionStatus} compact />
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="md:pl-60 flex min-h-screen flex-col">
        {/* Top Header Bar (Strict 1-row contract) */}
        <header className="sticky top-0 z-20 flex h-12 md:h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-[#263042] bg-white/95 dark:bg-[#121721]/95 px-4 sm:px-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-base font-bold tracking-tight md:hidden">
              NDC
            </span>
            <h1 className="truncate text-sm md:text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
              {currentNavMeta.label}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <StatusBadge status={connectionStatus} compact />
            {activeDevice && (
              <button
                type="button"
                disabled={connectionStatus === 'connecting'}
                onClick={() => connectToDeviceById(activeDevice.id)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#263042] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw size={13} aria-hidden="true" />
                Refresh
              </button>
            )}
          </div>
        </header>

        {/* Error Alert Strip */}
        {errorBanner && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-red-500/30 bg-red-500/10 px-4 sm:px-6 py-2.5 text-xs text-red-600 dark:text-red-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="font-medium underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active View Content */}
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-6 pb-20 sm:px-6 md:pb-8">
          {section === 'dashboard' && (
            <DashboardView
              devices={devices}
              activeDevice={activeDevice}
              connectionStatus={connectionStatus}
              dockStatus={dockStatus}
              ledState={ledState}
              latencyMs={latencyMs}
              lightingBusy={lightingBusy}
              onNavigate={setSection}
              onConnectDevice={(id) => void connectToDeviceById(id)}
              onDisconnect={handleDisconnect}
              onQuickTogglePower={(power) => void handleUpdateLed({ power })}
              onQuickScene={(sc) => void handleApplyScene(sc)}
              onQuickAddVirtualDock={() => void handleAddVirtualDock()}
            />
          )}

          {section === 'lighting' && (
            <LightingView
              connected={connectionStatus === 'connected'}
              ledState={ledState}
              colorPresets={colorPresets}
              customScenes={customScenes}
              busy={lightingBusy}
              onUpdateLed={(patch) => void handleUpdateLed(patch)}
              onApplyEffect={(fx, speed) => void handleApplyEffect(fx, speed)}
              onApplyScene={(sc) => void handleApplyScene(sc)}
              onSavePreset={(name, r, g, b) => {
                const next = [
                  ...colorPresets,
                  { id: `preset_${Date.now()}`, name, r, g, b },
                ];
                setColorPresets(next);
                saveColorPresets(next);
              }}
              onDeletePreset={(id) => {
                const next = colorPresets.filter((p) => p.id !== id);
                setColorPresets(next);
                saveColorPresets(next);
              }}
              onSaveCustomScene={(scene) => {
                const next = [
                  ...customScenes,
                  { ...scene, id: `scene_${Date.now()}` },
                ];
                setCustomScenes(next);
                saveCustomScenes(next);
              }}
              onNavigateDevices={() => setSection('devices')}
            />
          )}

          {section === 'audio' && (
            <AudioView
              targets={audioTargets}
              onAddTarget={(target) => {
                const next = [
                  ...audioTargets,
                  { ...target, id: `aud_${Date.now()}` },
                ];
                setAudioTargets(next);
                saveAudioTargets(next);
              }}
              onRemoveTarget={(id) => {
                const next = audioTargets.filter((t) => t.id !== id);
                setAudioTargets(next);
                saveAudioTargets(next);
              }}
            />
          )}

          {section === 'devices' && (
            <DevicesView
              devices={devices}
              activeDeviceId={activeDeviceId}
              connectionStatus={connectionStatus}
              timeoutMs={settings.requestTimeoutMs}
              retries={settings.retryCount}
              onAddDevice={handleAddDevice}
              onUpdateDevice={handleUpdateDevice}
              onRemoveDevice={handleRemoveDevice}
              onConnect={(id) => void connectToDeviceById(id)}
              onDisconnect={handleDisconnect}
              onAddVirtualDock={() => void handleAddVirtualDock()}
            />
          )}

          {section === 'dock' && (
            <DockView
              activeDevice={activeDevice}
              connectionStatus={connectionStatus}
              dockStatus={dockStatus}
              ledState={ledState}
              onRefresh={() => {
                if (activeDevice) void connectToDeviceById(activeDevice.id);
              }}
              onTestHardware={handleTestHardware}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              settings={settings}
              activeDevice={activeDevice}
              onUpdateSettings={(next) => {
                setSettings(next);
                saveSettings(next);
              }}
              onClearAllStorage={() => {
                handleDisconnect();
                clearAllNdcStorage();
                setDevices([]);
                setActiveDeviceId(null);
                setSettings(DEFAULT_SETTINGS);
                setColorPresets(DEFAULT_COLOR_PRESETS);
                setCustomScenes([]);
                setAudioTargets([]);
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (<= 15% aggregate height with 48px top bar) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-14 grid-cols-6 border-t border-slate-200 dark:border-[#263042] bg-white/95 dark:bg-[#121721]/95 backdrop-blur-sm md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-[#3E68BA] dark:text-[#5B8DEF]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
