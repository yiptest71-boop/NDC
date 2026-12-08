import {
  ArrowRight,
  Cpu,
  HardDrive,
  Lightbulb,
  Link2,
  Link2Off,
  Plus,
  Sliders,
  Volume2,
} from 'lucide-react';
import type {
  ConnectionStatus,
  Esp32LedTelemetry,
  Esp32StatusPayload,
  LightingScene,
  ManagedDevice,
  NavSection,
} from '../types/ndc';
import {
  DEVICE_CATEGORY_LABELS,
  SCENE_PRESETS,
  formatUptime,
  rgbToHex,
} from '../utils/esp32Logic';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  devices: ManagedDevice[];
  activeDevice: ManagedDevice | null;
  connectionStatus: ConnectionStatus;
  dockStatus: Esp32StatusPayload | null;
  ledState: Esp32LedTelemetry;
  latencyMs: number | null;
  lightingBusy: boolean;
  onNavigate: (section: NavSection) => void;
  onConnectDevice: (deviceId: string) => void;
  onDisconnect: () => void;
  onQuickTogglePower: (power: boolean) => void;
  onQuickScene: (scene: LightingScene) => void;
  onQuickAddVirtualDock: () => void;
}

export function DashboardView({
  devices,
  activeDevice,
  connectionStatus,
  dockStatus,
  ledState,
  latencyMs,
  lightingBusy,
  onNavigate,
  onConnectDevice,
  onDisconnect,
  onQuickTogglePower,
  onQuickScene,
  onQuickAddVirtualDock,
}: DashboardViewProps) {
  const isConnected = connectionStatus === 'connected';
  const currentHex = rgbToHex(ledState.r, ledState.g, ledState.b);

  return (
    <div className="space-y-6">
      {/* Primary Controller Status Panel */}
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Hardware Control Centre
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-[#E6EAF2]">
              NDC — Nexus Dock Control
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {activeDevice
                ? `Selected target: ${activeDevice.name} · ${activeDevice.host}:${activeDevice.port}${
                    activeDevice.isSimulated ? ' (Simulation Endpoint)' : ''
                  }`
                : 'No dock or standalone controller connected. Select a saved target or register a new ESP32.'}
            </p>
          </div>
          <StatusBadge status={connectionStatus} />
        </div>

        {/* Metrics Strip (Hairline Separated, Tabular Numerals) */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 dark:border-[#263042] pt-5 sm:grid-cols-4">
          <div>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              Dock Status
            </span>
            <span className="mt-1 block font-mono text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              {isConnected ? 'Online' : 'Offline'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              ESP32 Firmware
            </span>
            <span className="mt-1 block font-mono text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              {isConnected && dockStatus
                ? dockStatus.firmware
                : activeDevice?.firmwareVersion ?? 'Unavailable'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              Controller Uptime
            </span>
            <span className="mt-1 block font-mono text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              {isConnected && dockStatus ? formatUptime(dockStatus.uptime) : '—'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              Round-Trip
            </span>
            <span className="mt-1 block font-mono text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              {latencyMs !== null ? `${latencyMs} ms` : '—'}
            </span>
          </div>
        </div>

        {/* Primary Action Row */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {!activeDevice ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('devices')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#5B8DEF] px-4 py-2 text-sm font-medium text-white hover:bg-[#497BDE] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus size={16} aria-hidden="true" />
                Add ESP32 Device
              </button>
              <button
                type="button"
                onClick={onQuickAddVirtualDock}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 dark:border-[#263042] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Cpu size={16} aria-hidden="true" />
                Connect Virtual ESP32 Sandbox
              </button>
            </>
          ) : isConnected ? (
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 dark:border-[#263042] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Link2Off size={16} aria-hidden="true" />
              Disconnect
            </button>
          ) : (
            <button
              type="button"
              disabled={connectionStatus === 'connecting'}
              onClick={() => onConnectDevice(activeDevice.id)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#5B8DEF] px-4 py-2 text-sm font-medium text-white hover:bg-[#497BDE] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Link2 size={16} aria-hidden="true" />
              {connectionStatus === 'connecting' ? 'Connecting...' : 'Connect Active Device'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('dock')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 dark:border-[#263042] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] transition-colors cursor-pointer whitespace-nowrap"
          >
            Inspect Dock Hardware
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Two-column Quick Lighting + Saved Devices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Quick Lighting & Scene Selection */}
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Quick Lighting & Scenes
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {isConnected ? `${currentHex} · ${ledState.brightness}%` : 'Unavailable'}
            </span>
          </div>

          {!isConnected ? (
            <div className="mt-5 border-t border-slate-200 dark:border-[#263042] pt-5">
              <div className="flex items-start gap-3">
                <Lightbulb
                  size={20}
                  className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Controller Disconnected
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Connect an ESP32 dock or standalone LED controller to transmit RGB state and scene commands.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('lighting')}
                    className="mt-3 text-sm font-medium text-[#3E68BA] dark:text-[#5B8DEF] hover:underline cursor-pointer"
                  >
                    Open Lighting Workspace
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-5 border-t border-slate-200 dark:border-[#263042] pt-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="h-8 w-8 rounded border border-slate-300 dark:border-[#263042]"
                    style={{
                      backgroundColor: ledState.power ? currentHex : '#1E2533',
                    }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
                      WS2812B Output
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {ledState.power ? 'Active' : 'Powered Off'} · {ledState.effect}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={ledState.power}
                  disabled={lightingBusy}
                  onClick={() => onQuickTogglePower(!ledState.power)}
                  className={`min-h-[38px] min-w-[76px] rounded-md px-3 text-xs font-medium transition-colors cursor-pointer ${
                    ledState.power
                      ? 'bg-[#5B8DEF] text-white'
                      : 'border border-slate-300 dark:border-[#263042] bg-slate-100 dark:bg-[#19202D] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {ledState.power ? 'Power On' : 'Power Off'}
                </button>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Quick Scenes
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {SCENE_PRESETS.map((scene) => {
                    const active = ledState.scene === scene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        disabled={lightingBusy}
                        onClick={() => onQuickScene(scene.id)}
                        className={`min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#5B8DEF] bg-[#5B8DEF]/15 text-[#3E68BA] dark:text-[#8FB2F8]'
                            : 'border-slate-200 dark:border-[#263042] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#19202D]'
                        }`}
                      >
                        {scene.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Recently Used Devices */}
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Saved Devices
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('devices')}
              className="text-xs font-medium text-[#3E68BA] dark:text-[#5B8DEF] hover:underline cursor-pointer"
            >
              Manage All
            </button>
          </div>

          {devices.length === 0 ? (
            <div className="mt-5 border-t border-slate-200 dark:border-[#263042] pt-5">
              <div className="flex items-start gap-3">
                <HardDrive
                  size={20}
                  className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    No Saved Controllers
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Register your ESP32 SoftAP (192.168.4.1) or local LAN controller to reconnect in one tap.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-[#263042] border-t border-slate-200 dark:border-[#263042]">
              {devices.slice(0, 4).map((device) => {
                const isSelected = activeDevice?.id === device.id;
                const rowConnected = isSelected && isConnected;
                return (
                  <li
                    key={device.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
                        {device.name}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                        {DEVICE_CATEGORY_LABELS[device.category]} · {device.host}:{device.port}
                      </p>
                    </div>
                    {rowConnected ? (
                      <StatusBadge status="connected" compact />
                    ) : (
                      <button
                        type="button"
                        onClick={() => onConnectDevice(device.id)}
                        className="min-h-[36px] shrink-0 rounded-md border border-slate-300 dark:border-[#263042] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] transition-colors cursor-pointer"
                      >
                        Connect
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Section Shortcuts */}
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
          Control Modules
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate('lighting')}
            className="flex min-h-[56px] items-center justify-between rounded-md border border-slate-200 dark:border-[#263042] px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-[#19202D] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              <Lightbulb size={18} className="text-[#5B8DEF]" aria-hidden="true" />
              Lighting Studio
            </span>
            <ArrowRight size={15} className="text-slate-400" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('audio')}
            className="flex min-h-[56px] items-center justify-between rounded-md border border-slate-200 dark:border-[#263042] px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-[#19202D] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              <Volume2 size={18} className="text-[#5B8DEF]" aria-hidden="true" />
              Audio Targets
            </span>
            <ArrowRight size={15} className="text-slate-400" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dock')}
            className="flex min-h-[56px] items-center justify-between rounded-md border border-slate-200 dark:border-[#263042] px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-[#19202D] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              <Cpu size={18} className="text-[#5B8DEF]" aria-hidden="true" />
              NEXUS Dock I/O
            </span>
            <ArrowRight size={15} className="text-slate-400" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex min-h-[56px] items-center justify-between rounded-md border border-slate-200 dark:border-[#263042] px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-[#19202D] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
              <Sliders size={18} className="text-[#5B8DEF]" aria-hidden="true" />
              System & Source
            </span>
            <ArrowRight size={15} className="text-slate-400" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
