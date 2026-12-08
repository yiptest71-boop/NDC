import { useEffect, useState } from 'react';
import { Check, Copy, FileCode, Network, Trash2 } from 'lucide-react';
import type { AppSettings, ManagedDevice } from '../types/ndc';
import { probeEsp32Status } from '../services/esp32Client';
import { ConfirmDialog } from './ConfirmDialog';

interface FlutterSourceFile {
  path: string;
  size: number;
  content: string;
}

interface SettingsViewProps {
  settings: AppSettings;
  activeDevice: ManagedDevice | null;
  onUpdateSettings: (next: AppSettings) => void;
  onClearAllStorage: () => void;
}

export function SettingsView({
  settings,
  activeDevice,
  onUpdateSettings,
  onClearAllStorage,
}: SettingsViewProps) {
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagOutput, setDiagOutput] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [flutterFiles, setFlutterFiles] = useState<FlutterSourceFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<FlutterSourceFile | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoadingFiles(true);
    fetch('/api/flutter-files')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.files)) {
          setFlutterFiles(data.files);
          const readme = data.files.find((f: FlutterSourceFile) =>
            f.path.endsWith('README.md')
          );
          setSelectedFile(readme ?? data.files[0] ?? null);
        }
      })
      .catch(() => {
        setFlutterFiles([]);
      })
      .finally(() => setLoadingFiles(false));
  }, []);

  const handleDiagnostic = async () => {
    setDiagRunning(true);
    setDiagOutput(null);
    const target = activeDevice ?? { host: '192.168.4.1', port: 80 };
    const res = await probeEsp32Status(
      target,
      settings.requestTimeoutMs,
      settings.retryCount
    );
    setDiagRunning(false);
    setDiagOutput(
      res.ok
        ? `OK · ${target.host}:${target.port} · ${res.data?.device} (${res.data?.firmware}) · ${res.latencyMs}ms`
        : `FAILED (${res.status}) · ${target.host}:${target.port} · ${res.error}`
    );
  };

  const handleCopyFile = async () => {
    if (!selectedFile) return;
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Appearance & Behaviour */}
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6 space-y-5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#E6EAF2]">
            Appearance & Behaviour
          </h2>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Interface Theme
            </span>
            <div className="mt-2 inline-flex rounded-md border border-slate-300 dark:border-[#263042] p-1">
              {(['dark', 'light'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, theme: mode })}
                  className={`min-h-[36px] rounded px-4 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    settings.theme === mode
                      ? 'bg-[#5B8DEF] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {mode} Mode
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 dark:border-[#263042] pt-4">
            <label className="flex min-h-[40px] items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                Auto-reconnect to last selected device on launch
              </span>
              <input
                type="checkbox"
                checked={settings.autoReconnectOnLaunch}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    autoReconnectOnLaunch: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#5B8DEF]"
              />
            </label>
            <label className="flex min-h-[40px] items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                Haptic feedback on supported Android hardware
              </span>
              <input
                type="checkbox"
                checked={settings.hapticFeedback}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    hapticFeedback: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#5B8DEF]"
              />
            </label>
          </div>
        </section>

        {/* Network & Diagnostics */}
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6 space-y-5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#E6EAF2]">
            Network & Diagnostics
          </h2>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="settings-timeout"
                className="text-sm text-slate-700 dark:text-slate-200"
              >
                Request Timeout
              </label>
              <span className="font-mono text-xs text-[#3E68BA] dark:text-[#5B8DEF]">
                {settings.requestTimeoutMs} ms
              </span>
            </div>
            <input
              id="settings-timeout"
              type="range"
              min={1500}
              max={10000}
              step={500}
              value={settings.requestTimeoutMs}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  requestTimeoutMs: Number(e.target.value),
                })
              }
              className="ndc-slider mt-2 w-full bg-slate-200 dark:bg-[#263042]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="settings-retries"
                className="text-sm text-slate-700 dark:text-slate-200"
              >
                Automatic Retries
              </label>
              <span className="font-mono text-xs text-[#3E68BA] dark:text-[#5B8DEF]">
                {settings.retryCount}
              </span>
            </div>
            <input
              id="settings-retries"
              type="range"
              min={0}
              max={4}
              step={1}
              value={settings.retryCount}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  retryCount: Number(e.target.value),
                })
              }
              className="ndc-slider mt-2 w-full bg-slate-200 dark:bg-[#263042]"
            />
          </div>

          <div className="border-t border-slate-200 dark:border-[#263042] pt-4">
            <button
              type="button"
              disabled={diagRunning}
              onClick={handleDiagnostic}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#5B8DEF] px-4 text-sm font-medium text-white hover:bg-[#497BDE] disabled:opacity-50 cursor-pointer"
            >
              <Network size={15} aria-hidden="true" />
              {diagRunning ? 'Probing Endpoint...' : 'Run Connection Diagnostic'}
            </button>
            {diagOutput && (
              <p
                className={`mt-2.5 font-mono text-xs ${
                  diagOutput.startsWith('OK') ? 'text-emerald-500' : 'text-red-500'
                }`}
              >
                {diagOutput}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* About & Storage Reset */}
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
              About NDC & Firmware Compatibility
            </h3>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              NDC — Nexus Dock Control v1.0.0 · Android Package: com.nexus.dockcontrol
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              REST API Contract: GET /api/status · POST /api/led · POST /api/effect · POST /api/scene · POST /api/hardware/test
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-red-500/40 px-4 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer whitespace-nowrap"
          >
            <Trash2 size={15} aria-hidden="true" />
            Clear Local Settings
          </button>
        </div>
      </section>

      {/* Flutter Android Source & ESP32 Firmware Browser */}
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Flutter Android Project & ESP32 Firmware Source
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Complete Material 3 Flutter codebase (<code className="font-mono">flutter_app/</code>) ready to compile with{' '}
              <code className="font-mono">flutter build apk --release</code> in an Android/Flutter SDK environment.
            </p>
          </div>
          {selectedFile && (
            <button
              type="button"
              onClick={handleCopyFile}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#263042] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] cursor-pointer"
            >
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy File'}
            </button>
          )}
        </div>

        {loadingFiles ? (
          <p className="mt-4 text-sm text-slate-500">Loading project files...</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200 dark:border-[#263042] pt-4 lg:grid-cols-[280px_1fr]">
            <ul className="max-h-80 overflow-y-auto divide-y divide-slate-200 dark:divide-[#263042] rounded border border-slate-200 dark:border-[#263042]">
              {flutterFiles.map((file) => {
                const active = selectedFile?.path === file.path;
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(file)}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-left font-mono text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#5B8DEF]/15 text-[#3E68BA] dark:text-[#8FB2F8]'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#19202D]'
                      }`}
                    >
                      <FileCode size={13} className="shrink-0" aria-hidden="true" />
                      <span className="truncate">{file.path}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <pre className="max-h-80 overflow-auto rounded border border-slate-200 dark:border-[#263042] bg-slate-50 dark:bg-[#0B0E14] p-4 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
              {selectedFile?.content ?? 'Select a file to inspect source.'}
            </pre>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear All Local Settings"
        message="This removes all saved devices, presets, audio targets, and preferences from local storage."
        confirmLabel="Clear Storage"
        destructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearAllStorage();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
