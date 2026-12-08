import { useState } from 'react';
import {
  Activity,
  Cpu,
  Edit2,
  Link2,
  Link2Off,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ConnectionStatus,
  DeviceCategory,
  ManagedDevice,
} from '../types/ndc';
import {
  DEVICE_CATEGORY_LABELS,
  validateHost,
  validatePort,
} from '../utils/esp32Logic';
import { probeEsp32Status } from '../services/esp32Client';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusBadge } from './StatusBadge';

interface DevicesViewProps {
  devices: ManagedDevice[];
  activeDeviceId: string | null;
  connectionStatus: ConnectionStatus;
  timeoutMs: number;
  retries: number;
  onAddDevice: (device: Omit<ManagedDevice, 'id'>) => void;
  onUpdateDevice: (device: ManagedDevice) => void;
  onRemoveDevice: (id: string) => void;
  onConnect: (id: string) => void;
  onDisconnect: () => void;
  onAddVirtualDock: () => void;
}

export function DevicesView({
  devices,
  activeDeviceId,
  connectionStatus,
  timeoutMs,
  retries,
  onAddDevice,
  onUpdateDevice,
  onRemoveDevice,
  onConnect,
  onDisconnect,
  onAddVirtualDock,
}: DevicesViewProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedDevice | null>(null);

  const [name, setName] = useState('NEXUS Desk Dock');
  const [category, setCategory] = useState<DeviceCategory>('esp32');
  const [host, setHost] = useState('192.168.4.1');
  const [port, setPort] = useState('80');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [testing, setTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [pendingDelete, setPendingDelete] = useState<ManagedDevice | null>(null);

  const openNew = () => {
    setEditing(null);
    setName('NEXUS Desk Dock');
    setCategory('esp32');
    setHost('192.168.4.1');
    setPort('80');
    setValidationError(null);
    setTestFeedback(null);
    setEditorOpen(true);
  };

  const openEdit = (device: ManagedDevice) => {
    setEditing(device);
    setName(device.name);
    setCategory(device.category);
    setHost(device.host);
    setPort(String(device.port));
    setValidationError(null);
    setTestFeedback(null);
    setEditorOpen(true);
  };

  const validateFields = (): boolean => {
    if (!name.trim()) {
      setValidationError('Enter a device name.');
      return false;
    }
    const hostErr = validateHost(host);
    if (hostErr) {
      setValidationError(hostErr);
      return false;
    }
    const portErr = validatePort(port);
    if (portErr) {
      setValidationError(portErr);
      return false;
    }
    setValidationError(null);
    return true;
  };

  const handleTest = async () => {
    if (!validateFields()) return;
    setTesting(true);
    setTestFeedback(null);
    const res = await probeEsp32Status(
      {
        host: host.trim(),
        port: Number(port),
        basePath: editing?.basePath,
      },
      timeoutMs,
      retries
    );
    setTesting(false);
    setTestFeedback({
      ok: res.ok,
      message: res.ok
        ? `Verified ${res.data?.device} (${res.data?.firmware}) in ${res.latencyMs ?? 0}ms`
        : res.error ?? 'Connection failed',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;
    if (editing) {
      onUpdateDevice({
        ...editing,
        name: name.trim(),
        category,
        host: host.trim(),
        port: Number(port),
      });
    } else {
      onAddDevice({
        name: name.trim(),
        category,
        host: host.trim(),
        port: Number(port),
      });
    }
    setEditorOpen(false);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-[#E6EAF2]">
              Device Management
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Register ESP32 docks, standalone LED controllers, network devices, or custom integrations. Default ESP32 AP address is{' '}
              <code className="font-mono text-xs">192.168.4.1</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAddVirtualDock}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 dark:border-[#263042] px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] cursor-pointer whitespace-nowrap"
            >
              <Cpu size={16} aria-hidden="true" />
              Add Virtual ESP32 Sandbox
            </button>
            <button
              type="button"
              onClick={openNew}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#5B8DEF] px-4 py-2 text-sm font-medium text-white hover:bg-[#497BDE] cursor-pointer whitespace-nowrap"
            >
              <Plus size={16} aria-hidden="true" />
              Add Device
            </button>
          </div>
        </div>

        {editorOpen && (
          <form
            onSubmit={handleSave}
            className="mt-6 space-y-4 border-t border-slate-200 dark:border-[#263042] pt-5"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#E6EAF2]">
              {editing ? `Edit Device: ${editing.name}` : 'Add New Controller'}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dev-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Device Name
                </label>
                <input
                  id="dev-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="dev-cat"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Device Category
                </label>
                <select
                  id="dev-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DeviceCategory)}
                  className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                >
                  {(Object.keys(DEVICE_CATEGORY_LABELS) as DeviceCategory[]).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {DEVICE_CATEGORY_LABELS[cat]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
              <div>
                <label
                  htmlFor="dev-host"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  IP Address or Local Hostname
                </label>
                <input
                  id="dev-host"
                  type="text"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder="192.168.4.1"
                  className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 font-mono text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="dev-port"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Port
                </label>
                <input
                  id="dev-port"
                  type="number"
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-md border border-slate-300 dark:border-[#263042] bg-slate-50 dark:bg-[#19202D] px-3 font-mono text-sm text-slate-900 dark:text-[#E6EAF2] focus:border-[#5B8DEF] focus:outline-none"
                />
              </div>
            </div>

            {validationError && (
              <p className="text-xs text-red-500" role="alert">
                {validationError}
              </p>
            )}

            {testFeedback && (
              <p
                className={`font-mono text-xs ${
                  testFeedback.ok ? 'text-emerald-500' : 'text-red-500'
                }`}
                role="status"
              >
                {testFeedback.message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-slate-300 dark:border-[#263042] px-4 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] disabled:opacity-50 cursor-pointer"
              >
                <Activity size={15} aria-hidden="true" />
                {testing ? 'Testing...' : 'Test Connection'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[40px] rounded-md border border-slate-300 dark:border-[#263042] px-4 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-md bg-[#5B8DEF] px-4 text-sm font-medium text-white hover:bg-[#497BDE] cursor-pointer"
                >
                  Save Device
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {devices.length === 0 ? (
        <section className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#E6EAF2]">
            No Devices Registered
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Click &ldquo;Add Device&rdquo; to enter your ESP32 IP address (192.168.4.1), or use &ldquo;Add Virtual ESP32 Sandbox&rdquo; to test the full HTTP protocol against the local simulator.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {devices.map((device) => {
            const isSelected = activeDeviceId === device.id;
            const rowStatus: ConnectionStatus = isSelected
              ? connectionStatus
              : 'disconnected';
            return (
              <section
                key={device.id}
                className="rounded-lg border border-slate-200 dark:border-[#263042] bg-white dark:bg-[#121721] p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-[#E6EAF2]">
                      {device.name}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {DEVICE_CATEGORY_LABELS[device.category]} · {device.host}:
                      {device.port}
                      {device.isSimulated ? ' · Simulation Mode' : ''}
                    </p>
                  </div>
                  <StatusBadge status={rowStatus} compact />
                </div>

                {device.firmwareVersion && (
                  <p className="mt-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    Last Verified Firmware: {device.firmwareVersion}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-200 dark:border-[#263042] pt-4">
                  {isSelected && rowStatus === 'connected' ? (
                    <button
                      type="button"
                      onClick={onDisconnect}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#263042] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] cursor-pointer"
                    >
                      <Link2Off size={14} aria-hidden="true" />
                      Disconnect
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isSelected && rowStatus === 'connecting'}
                      onClick={() => onConnect(device.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#5B8DEF] px-3.5 text-xs font-medium text-white hover:bg-[#497BDE] disabled:opacity-50 cursor-pointer"
                    >
                      <Link2 size={14} aria-hidden="true" />
                      {isSelected && rowStatus === 'connecting'
                        ? 'Connecting...'
                        : 'Connect'}
                    </button>
                  )}

                  {!device.isSimulated && (
                    <button
                      type="button"
                      onClick={() => openEdit(device)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#263042] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#19202D] cursor-pointer"
                    >
                      <Edit2 size={13} aria-hidden="true" />
                      Edit
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label={`Remove device ${device.name}`}
                    onClick={() => setPendingDelete(device)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#263042] px-3 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Remove Device"
        message={
          pendingDelete
            ? `Remove "${pendingDelete.name}" (${pendingDelete.host}) from saved devices?`
            : ''
        }
        confirmLabel="Remove Device"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) onRemoveDevice(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
