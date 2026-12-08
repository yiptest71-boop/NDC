import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  ConnectionStatus,
  Esp32LedTelemetry,
  Esp32StatusPayload,
  ManagedDevice,
} from '../types/ndc';
import {
  NEXUS_HARDWARE_PINS,
  formatUptime,
  rgbToHex,
} from '../utils/esp32Logic';
import { StatusBadge } from './StatusBadge';

interface DockViewProps {
  activeDevice: ManagedDevice | null;
  connectionStatus: ConnectionStatus;
  dockStatus: Esp32StatusPayload | null;
  ledState: Esp32LedTelemetry;
  onRefresh: () => void;
  onTestHardware: (component: string) => Promise<string>;
}

export function DockView({
  activeDevice,
  connectionStatus,
  dockStatus,
  ledState,
  onRefresh,
  onTestHardware,
}: DockViewProps) {
  const [testLog, setTestLog] = useState<string | null>(null);
  const [testingComponent, setTestingComponent] = useState<string | null>(null);

  const isConnected = connectionStatus === 'connected';
  const activeColor = rgbToHex(ledState.r, ledState.g, ledState.b);

  const handleTest = async (component: string) => {
    setTestingComponent(component);
    const msg = await onTestHardware(component);
    setTestLog(msg);
    setTestingComponent(null);
  };

  const subsystems = [
    {
      id: 'oled',
      name: '0.96" SSD1306 I2C OLED',
      pins: 'SDA GPIO 21 · SCL GPIO 22',
      state: isConnected ? dockStatus?.hardware.oled ?? null : null,
    },
    {
      id: 'encoder',
      name: 'Rotary Encoder',
      pins: 'CLK GPIO 18 · DT GPIO 19 · SW GPIO 33',
      state: isConnected ? dockStatus?.hardware.encoder ?? null : null,
    },
    {
      id: 'touch',
      name: 'Capacitive Touch Sensors (4x)',
      pins: 'GPIO 25 · 26 · 27 · 32',
      state: isConnected ? dockStatus?.hardware.touch ?? null : null,
    },
    {
      id: 'led',
      name: 'WS2812B LED Strip',
      pins: 'DATA GPIO 23',
      state: isConnected ? dockStatus?.hardware.ledStrip ?? true : null,
    },
  ];

  const renderAvailability = (val: boolean | null) => {
    if (!isConnected) return 'Unreported (Disconnected)';
    if (val === true) return 'Detected & Ready';
    if (val === false) return 'Not Installed / Disabled';
    return 'Not Reported by Firmware';
  };

  return (
    <div className="space-y-6">
      {/* Telemetry & Hardware Schematic Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-[#E6EAF2]">
                NEXUS Dock Controller
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                ESP32 DevKit V1 hardware telemetry & subsystem verification
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={connectionStatus} compact />
              <button
                type="button"
                disabled={!activeDevice || connectionStatus === 'connecting'}
                onClick={onRefresh}
                aria-label="Refresh dock telemetry"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#263042] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Refresh
              </button>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-slate-200 dark:divide-[#263042] border-t border-slate-200 dark:border-[#263042] text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Target Board</dt>
              <dd className="font-mono text-slate-900 dark:text-[#E6EAF2]">
                ESP32 DevKit V1
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Firmware Version</dt>
              <dd className="font-mono text-slate-900 dark:text-[#E6EAF2]">
                {isConnected && dockStatus ? dockStatus.firmware : 'Disconnected'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Reported IP</dt>
              <dd className="font-mono text-slate-900 dark:text-[#E6EAF2]">
                {isConnected && dockStatus
                  ? dockStatus.ip
                  : activeDevice?.host ?? '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Uptime</dt>
              <dd className="font-mono text-slate-900 dark:text-[#E6EAF2]">
                {isConnected && dockStatus ? formatUptime(dockStatus.uptime) : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">WS2812B Status</dt>
              <dd className="font-mono text-slate-900 dark:text-[#E6EAF2]">
                {isConnected
                  ? ledState.power
                    ? `Active (${activeColor} · ${ledState.brightness}%)`
                    : 'Standby'
                  : 'Unavailable'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Technical Hardware Block Diagram SVG */}
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Hardware Bus Topology
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Live architectural state for planned dock peripherals
            </p>
          </div>
          <svg
            viewBox="0 0 360 220"
            className="mt-4 w-full rounded border border-slate-200 dark:border-[#263042] bg-slate-50 dark:bg-[#0B0E14]"
            role="img"
            aria-label="ESP32 DevKit V1 hardware pinout topology diagram"
          >
            {/* Central ESP32 MCU */}
            <rect
              x="120"
              y="62"
              width="120"
              height="96"
              rx="4"
              fill="#121721"
              stroke={isConnected ? '#5B8DEF' : '#334155'}
              strokeWidth="1.5"
            />
            <text x="180" y="102" textAnchor="middle" fill="#E6EAF2" fontSize="11" fontFamily="monospace">
              ESP32 DevKit V1
            </text>
            <text
              x="180"
              y="122"
              textAnchor="middle"
              fill={isConnected ? '#34A874' : '#64748B'}
              fontSize="10"
              fontFamily="monospace"
            >
              {isConnected ? 'ONLINE' : 'DISCONNECTED'}
            </text>

            {/* OLED I2C Top Left */}
            <line x1="120" y1="82" x2="78" y2="42" stroke="#475569" strokeWidth="1.2" />
            <rect x="12" y="16" width="96" height="36" rx="3" fill="#19202D" stroke="#334155" />
            <text x="60" y="32" textAnchor="middle" fill="#E6EAF2" fontSize="9" fontFamily="monospace">
              SSD1306 OLED
            </text>
            <text x="60" y="45" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
              SDA 21 · SCL 22
            </text>

            {/* WS2812B Top Right */}
            <line x1="240" y1="82" x2="282" y2="42" stroke="#475569" strokeWidth="1.2" />
            <rect
              x="252"
              y="16"
              width="96"
              height="36"
              rx="3"
              fill="#19202D"
              stroke={isConnected && ledState.power ? activeColor : '#334155'}
              strokeWidth={isConnected && ledState.power ? '2' : '1'}
            />
            <text x="300" y="32" textAnchor="middle" fill="#E6EAF2" fontSize="9" fontFamily="monospace">
              WS2812B Strip
            </text>
            <text x="300" y="45" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
              DATA GPIO 23
            </text>

            {/* Rotary Encoder Bottom Left */}
            <line x1="120" y1="138" x2="78" y2="178" stroke="#475569" strokeWidth="1.2" />
            <rect x="12" y="168" width="96" height="36" rx="3" fill="#19202D" stroke="#334155" />
            <text x="60" y="184" textAnchor="middle" fill="#E6EAF2" fontSize="9" fontFamily="monospace">
              Rotary Encoder
            </text>
            <text x="60" y="197" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
              GPIO 18 · 19 · 33
            </text>

            {/* Touch Sensors Bottom Right */}
            <line x1="240" y1="138" x2="282" y2="178" stroke="#475569" strokeWidth="1.2" />
            <rect x="252" y="168" width="96" height="36" rx="3" fill="#19202D" stroke="#334155" />
            <text x="300" y="184" textAnchor="middle" fill="#E6EAF2" fontSize="9" fontFamily="monospace">
              4x Touch Pads
            </text>
            <text x="300" y="197" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
              GPIO 25·26·27·32
            </text>
          </svg>
        </section>
      </div>

      {/* Subsystem Availability & Diagnostic Tests */}
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
          Peripheral Diagnostics
        </h3>
        <ul className="mt-4 divide-y divide-slate-200 dark:divide-[#263042] border-t border-slate-200 dark:border-[#263042]">
          {subsystems.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5"
            >
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
                  {item.name}
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {item.pins} · {renderAvailability(item.state)}
                </p>
              </div>
              <button
                type="button"
                disabled={!isConnected || testingComponent === item.id}
                onClick={() => handleTest(item.id)}
                className="min-h-[38px] rounded-md border border-slate-300 dark:border-[#263042] px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {testingComponent === item.id ? 'Testing...' : 'Test Component'}
              </button>
            </li>
          ))}
        </ul>
        {testLog && (
          <p className="mt-3 font-mono text-xs text-slate-600 dark:text-slate-300" role="status">
            {testLog}
          </p>
        )}
      </section>

      {/* Complete GPIO Pinout Table */}
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
          ESP32 GPIO Pin Assignment Reference
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#263042] text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">GPIO</th>
                <th className="py-2 pr-4 font-medium">Signal</th>
                <th className="py-2 pr-4 font-medium">Component</th>
                <th className="py-2 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#263042]">
              {NEXUS_HARDWARE_PINS.map((pin) => (
                <tr key={`${pin.gpio}-${pin.signal}`}>
                  <td className="py-2.5 pr-4 font-mono text-xs text-[#3E68BA] dark:text-[#5B8DEF]">
                    GPIO {pin.gpio}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-900 dark:text-[#E6EAF2]">
                    {pin.signal}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-700 dark:text-slate-300">
                    {pin.component}
                  </td>
                  <td className="py-2.5 text-xs text-slate-500 dark:text-slate-400">
                    {pin.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
