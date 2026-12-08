import { useState } from 'react';
import { Plus, Trash2, Volume2 } from 'lucide-react';
import type { AudioIntegrationType, AudioTargetDevice } from '../types/ndc';
import {
  AUDIO_CAPABILITIES_BY_TYPE,
  AUDIO_CAPABILITY_LABELS,
  AUDIO_INTEGRATION_LABELS,
  validateHost,
  validatePort,
} from '../utils/esp32Logic';
import { ConfirmDialog } from './ConfirmDialog';

interface AudioViewProps {
  targets: AudioTargetDevice[];
  onAddTarget: (target: Omit<AudioTargetDevice, 'id'>) => void;
  onRemoveTarget: (id: string) => void;
}

export function AudioView({ targets, onAddTarget, onRemoveTarget }: AudioViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [integrationType, setIntegrationType] =
    useState<AudioIntegrationType>('windowsCompanion');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('9120');
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AudioTargetDevice | null>(null);

  const needsEndpoint =
    integrationType === 'windowsCompanion' || integrationType === 'networkAudio';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Enter an audio target name.');
      return;
    }
    if (needsEndpoint) {
      const hostErr = validateHost(host);
      if (hostErr) {
        setFormError(hostErr);
        return;
      }
      const portErr = validatePort(port);
      if (portErr) {
        setFormError(portErr);
        return;
      }
    }

    setFormError(null);
    onAddTarget({
      name: name.trim(),
      integrationType,
      endpointHost: needsEndpoint ? host.trim() : undefined,
      endpointPort: needsEndpoint ? Number(port) : undefined,
      isConnected: false,
      lastConnectionState: needsEndpoint
        ? 'Configured · Companion service unreachable from browser'
        : 'Platform integration standby (Android OS native)',
      volume: 60,
      muted: false,
    });
    setName('');
    setHost('');
    setPort('9120');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Audio Target Integrations
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Controls are exposed strictly by what each integration supports. Unconnected targets never display fake volume sliders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#5B8DEF] px-4 py-2 text-sm font-medium text-white hover:bg-[#497BDE] cursor-pointer whitespace-nowrap"
          >
            <Plus size={16} aria-hidden="true" />
            {showForm ? 'Close Form' : 'Add Audio Target'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 border-t border-slate-200 dark:border-[#263042] pt-5"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="audio-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Target Name
                </label>
                <input
                  id="audio-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Workstation Audio Bridge"
                  className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="audio-type"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Integration Architecture
                </label>
                <select
                  id="audio-type"
                  value={integrationType}
                  onChange={(e) =>
                    setIntegrationType(e.target.value as AudioIntegrationType)
                  }
                  className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                >
                  {(Object.keys(AUDIO_INTEGRATION_LABELS) as AudioIntegrationType[]).map(
                    (key) => (
                      <option key={key} value={key}>
                        {AUDIO_INTEGRATION_LABELS[key]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {needsEndpoint && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="audio-host"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Companion Host / IP
                  </label>
                  <input
                    id="audio-host"
                    type="text"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    placeholder="192.168.1.40"
                    className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 font-mono text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="audio-port"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Port
                  </label>
                  <input
                    id="audio-port"
                    type="number"
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 font-mono text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {formError && (
              <p className="text-xs text-red-500" role="alert">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[40px] rounded-md border border-slate-300 dark:border-[#263042] px-4 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-md bg-[#5B8DEF] px-4 text-sm font-medium text-white hover:bg-[#497BDE] cursor-pointer"
              >
                Save Audio Target
              </button>
            </div>
          </form>
        )}
      </section>

      {targets.length === 0 ? (
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
          <div className="flex items-start gap-3">
            <Volume2 size={20} className="mt-0.5 text-slate-400" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#E6EAF2]">
                No Audio Targets Configured
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add a Windows Companion service, Android audio session, Bluetooth HFP/A2DP target, or network audio endpoint.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {targets.map((target) => {
            const capabilities = AUDIO_CAPABILITIES_BY_TYPE[target.integrationType];
            return (
              <section
                key={target.id}
                className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
                      {target.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {AUDIO_INTEGRATION_LABELS[target.integrationType]}
                      {target.endpointHost
                        ? ` · ${target.endpointHost}:${target.endpointPort}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove audio target ${target.name}`}
                    onClick={() => setPendingDelete(target)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-200 dark:border-[#263042] pt-4 text-xs">
                  <p className="font-mono text-slate-600 dark:text-slate-300">
                    Connection: {target.isConnected ? 'Connected' : 'Disconnected'}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Last State: {target.lastConnectionState}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Supported Controls:{' '}
                    {capabilities.map((c) => AUDIO_CAPABILITY_LABELS[c]).join(' · ')}
                  </p>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Remove Audio Target"
        message={
          pendingDelete
            ? `Remove "${pendingDelete.name}" from configured audio targets?`
            : ''
        }
        confirmLabel="Remove"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) onRemoveTarget(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
