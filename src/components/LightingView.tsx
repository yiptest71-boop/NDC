import { useEffect, useState } from 'react';
import { BookmarkPlus, Link2Off, Power, Trash2 } from 'lucide-react';
import type {
  CustomScene,
  Esp32LedTelemetry,
  LightingEffect,
  LightingScene,
  SavedColorPreset,
} from '../types/ndc';
import { SCENE_PRESETS, parseHexColor, rgbToHex } from '../utils/esp32Logic';

interface LightingViewProps {
  connected: boolean;
  ledState: Esp32LedTelemetry;
  colorPresets: SavedColorPreset[];
  customScenes: CustomScene[];
  busy: boolean;
  onUpdateLed: (patch: Partial<{ power: boolean; r: number; g: number; b: number; brightness: number }>) => void;
  onApplyEffect: (effect: LightingEffect, speed?: number) => void;
  onApplyScene: (scene: LightingScene) => void;
  onSavePreset: (name: string, r: number, g: number, b: number) => void;
  onDeletePreset: (id: string) => void;
  onSaveCustomScene: (scene: Omit<CustomScene, 'id'>) => void;
  onNavigateDevices: () => void;
}

const EFFECTS: Array<{ id: LightingEffect; label: string; supportsSpeed: boolean }> = [
  { id: 'solid', label: 'Static', supportsSpeed: false },
  { id: 'breathing', label: 'Breathing', supportsSpeed: true },
  { id: 'colour_cycle', label: 'Colour Cycle', supportsSpeed: true },
  { id: 'chaser', label: 'Chaser', supportsSpeed: true },
];

export function LightingView({
  connected,
  ledState,
  colorPresets,
  customScenes,
  busy,
  onUpdateLed,
  onApplyEffect,
  onApplyScene,
  onSavePreset,
  onDeletePreset,
  onSaveCustomScene,
  onNavigateDevices,
}: LightingViewProps) {
  const currentHex = rgbToHex(ledState.r, ledState.g, ledState.b);
  const [hexInput, setHexInput] = useState(currentHex);
  const [hexError, setHexError] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [sceneName, setSceneName] = useState('');

  useEffect(() => {
    setHexInput(currentHex);
    setHexError(null);
  }, [currentHex]);

  const activeEffectMeta = EFFECTS.find((e) => e.id === ledState.effect) ?? EFFECTS[0];

  const handleApplyHex = () => {
    const parsed = parseHexColor(hexInput);
    if (!parsed) {
      setHexError('Enter a valid 6-digit HEX code (e.g. #8AAFC8)');
      return;
    }
    setHexError(null);
    onUpdateLed({ ...parsed, power: true });
  };

  return (
    <div className="space-y-6">
      {!connected && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <Link2Off size={18} className="shrink-0 text-amber-500" aria-hidden="true" />
            <p className="text-sm text-slate-800 dark:text-slate-200">
              No ESP32 controller connected. Lighting changes are locked until a controller acknowledges commands.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateDevices}
            className="min-h-[38px] rounded-md border border-amber-500/50 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer whitespace-nowrap"
          >
            Go to Devices
          </button>
        </div>
      )}

      {/* Live Preview & Master Power */}
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="h-16 w-16 shrink-0 rounded-md border border-slate-300 dark:border-[#263042] transition-colors"
              style={{
                backgroundColor:
                  connected && ledState.power ? currentHex : 'rgba(30,37,51,0.5)',
                opacity: connected && ledState.power ? Math.max(0.25, ledState.brightness / 100) : 0.4,
              }}
              aria-label={`Live LED preview ${currentHex}`}
            />
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-[#E6EAF2]">
                WS2812B Lighting Channel
              </h2>
              <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                {connected
                  ? `${ledState.power ? 'Active' : 'Off'} · RGB(${ledState.r}, ${ledState.g}, ${ledState.b}) · ${currentHex} · ${ledState.brightness}%`
                  : 'Disconnected · Telemetry Unavailable'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={ledState.power}
            disabled={!connected || busy}
            onClick={() => onUpdateLed({ power: !ledState.power })}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              ledState.power && connected
                ? 'bg-[#5B8DEF] text-white hover:bg-[#497BDE]'
                : 'border border-slate-300 dark:border-[#263042] bg-slate-100 dark:bg-[#19202D] text-slate-700 dark:text-slate-200'
            }`}
          >
            <Power size={16} aria-hidden="true" />
            {ledState.power ? 'Power On' : 'Power Off'}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* RGB + HEX + Brightness */}
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6 space-y-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
            Color & Brightness
          </h3>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label htmlFor="color-picker-native" className="text-sm text-slate-600 dark:text-slate-300">
                Color Picker
              </label>
              <input
                id="color-picker-native"
                type="color"
                disabled={!connected || busy}
                value={currentHex}
                onChange={(e) => {
                  const parsed = parseHexColor(e.target.value);
                  if (parsed) onUpdateLed({ ...parsed, power: true });
                }}
                className="h-10 w-16 cursor-pointer rounded border border-slate-300 dark:border-[#263042] bg-transparent p-0.5 disabled:opacity-40"
              />
            </div>

            {(['r', 'g', 'b'] as const).map((channel) => {
              const label = channel === 'r' ? 'Red' : channel === 'g' ? 'Green' : 'Blue';
              const val = ledState[channel];
              return (
                <div key={channel} className="grid grid-cols-[64px_1fr_44px] items-center gap-3">
                  <label
                    htmlFor={`slider-${channel}`}
                    className="text-sm text-slate-600 dark:text-slate-300"
                  >
                    {label}
                  </label>
                  <input
                    id={`slider-${channel}`}
                    type="range"
                    min={0}
                    max={255}
                    disabled={!connected || busy}
                    value={val}
                    onChange={(e) =>
                      onUpdateLed({ [channel]: Number(e.target.value), power: true })
                    }
                    className="ndc-slider w-full bg-slate-200 dark:bg-[#263042]"
                  />
                  <span className="text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                    {val}
                  </span>
                </div>
              );
            })}

            <div className="border-t border-slate-200 dark:border-[#263042] pt-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="slider-brightness"
                  className="text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Brightness
                </label>
                <span className="font-mono text-sm text-[#3E68BA] dark:text-[#5B8DEF]">
                  {ledState.brightness}%
                </span>
              </div>
              <input
                id="slider-brightness"
                type="range"
                min={0}
                max={100}
                disabled={!connected || busy}
                value={ledState.brightness}
                onChange={(e) => onUpdateLed({ brightness: Number(e.target.value) })}
                className="ndc-slider mt-2 w-full bg-slate-200 dark:bg-[#263042]"
              />
            </div>

            <div className="border-t border-slate-200 dark:border-[#263042] pt-4">
              <label
                htmlFor="hex-input"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                HEX Color Input
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="hex-input"
                  type="text"
                  disabled={!connected || busy}
                  value={hexInput}
                  onChange={(e) => setHexInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApplyHex();
                  }}
                  placeholder="#8AAFC8"
                  className="min-h-[42px] flex-1 rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 font-mono text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none disabled:opacity-40"
                />
                <button
                  type="button"
                  disabled={!connected || busy}
                  onClick={handleApplyHex}
                  className="min-h-[42px] rounded-md bg-[#5B8DEF] px-4 text-sm font-medium text-white hover:bg-[#497BDE] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  Apply HEX
                </button>
              </div>
              {hexError && (
                <p className="mt-1.5 text-xs text-red-500" role="alert">
                  {hexError}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Effects + Scenes */}
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6 space-y-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Lighting Effects
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {EFFECTS.map((fx) => {
                const active = ledState.effect === fx.id;
                return (
                  <button
                    key={fx.id}
                    type="button"
                    disabled={!connected || busy}
                    onClick={() => onApplyEffect(fx.id, fx.supportsSpeed ? ledState.speed : undefined)}
                    className={`min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'border-[#5B8DEF] bg-[#5B8DEF]/15 text-[#3E68BA] dark:text-[#8FB2F8]'
                        : 'border-slate-200 dark:border-[#263042] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#19202D]'
                    }`}
                  >
                    {fx.label}
                  </button>
                );
              })}
            </div>

            {activeEffectMeta.supportsSpeed && (
              <div className="mt-4 border-t border-slate-200 dark:border-[#263042] pt-4">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="effect-speed"
                    className="text-sm text-slate-700 dark:text-slate-200"
                  >
                    Effect Speed
                  </label>
                  <span className="font-mono text-xs text-[#3E68BA] dark:text-[#5B8DEF]">
                    {ledState.speed}%
                  </span>
                </div>
                <input
                  id="effect-speed"
                  type="range"
                  min={1}
                  max={100}
                  disabled={!connected || busy}
                  value={ledState.speed}
                  onChange={(e) =>
                    onApplyEffect(ledState.effect, Number(e.target.value))
                  }
                  className="ndc-slider mt-2 w-full bg-slate-200 dark:bg-[#263042]"
                />
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-[#263042] pt-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Scene Presets
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {SCENE_PRESETS.map((scene) => {
                const active = ledState.scene === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    disabled={!connected || busy}
                    onClick={() => onApplyScene(scene.id)}
                    className={`min-h-[54px] rounded-md border p-3 text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'border-[#5B8DEF] bg-[#5B8DEF]/15'
                        : 'border-slate-200 dark:border-[#263042] hover:bg-slate-100 dark:hover:bg-[#19202D]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
                        {scene.label}
                      </span>
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-slate-400/40"
                        style={{ backgroundColor: rgbToHex(scene.r, scene.g, scene.b) }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="mt-1 block font-mono text-xs text-slate-500 dark:text-slate-400">
                      {scene.brightness}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Saved Color Presets + Custom Scenes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
            Saved Color Presets
          </h3>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset label (e.g. Studio Slate)"
              aria-label="New color preset name"
              className="min-h-[40px] flex-1 rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const name = presetName.trim() || currentHex;
                onSavePreset(name, ledState.r, ledState.g, ledState.b);
                setPresetName('');
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#263042] px-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] cursor-pointer whitespace-nowrap"
            >
              <BookmarkPlus size={15} aria-hidden="true" />
              Save Current
            </button>
          </div>

          <ul className="mt-4 divide-y divide-slate-200 dark:divide-[#263042] border-t border-slate-200 dark:border-[#263042]">
            {colorPresets.map((preset) => {
              const hex = rgbToHex(preset.r, preset.g, preset.b);
              return (
                <li
                  key={preset.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <button
                    type="button"
                    disabled={!connected || busy}
                    onClick={() =>
                      onUpdateLed({ r: preset.r, g: preset.g, b: preset.b, power: true })
                    }
                    className="flex min-h-[40px] flex-1 items-center gap-3 text-left disabled:opacity-50 cursor-pointer"
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-sm border border-slate-300 dark:border-[#263042]"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
                      {preset.name}
                    </span>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {hex}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete preset ${preset.name}`}
                    onClick={() => onDeletePreset(preset.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
            Custom Scenes
          </h3>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={sceneName}
              onChange={(e) => setSceneName(e.target.value)}
              placeholder="Custom scene name"
              aria-label="New custom scene name"
              className="min-h-[40px] flex-1 rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!sceneName.trim()) return;
                onSaveCustomScene({
                  name: sceneName.trim(),
                  r: ledState.r,
                  g: ledState.g,
                  b: ledState.b,
                  brightness: ledState.brightness,
                  effect: ledState.effect,
                });
                setSceneName('');
              }}
              className="min-h-[40px] rounded-md border border-slate-300 dark:border-[#263042] px-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] cursor-pointer whitespace-nowrap"
            >
              Save Scene
            </button>
          </div>

          {customScenes.length === 0 ? (
            <p className="mt-4 border-t border-slate-200 dark:border-[#263042] pt-4 text-sm text-slate-500 dark:text-slate-400">
              No custom scenes saved yet. Capture the current color, brightness, and effect as a reusable local preset.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-[#263042] border-t border-slate-200 dark:border-[#263042]">
              {customScenes.map((sc) => (
                <li key={sc.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-[#E6EAF2]">
                      {sc.name}
                    </p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {rgbToHex(sc.r, sc.g, sc.b)} · {sc.brightness}% · {sc.effect}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!connected || busy}
                    onClick={() => {
                      onUpdateLed({
                        r: sc.r,
                        g: sc.g,
                        b: sc.b,
                        brightness: sc.brightness,
                        power: true,
                      });
                      onApplyEffect(sc.effect);
                    }}
                    className="min-h-[36px] rounded-md border border-slate-300 dark:border-[#263042] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] disabled:opacity-40 cursor-pointer"
                  >
                    Apply
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
