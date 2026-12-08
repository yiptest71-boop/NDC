import { AlertTriangle, CheckCircle2, Link2Off, RefreshCw, WifiOff } from 'lucide-react';
import type { ConnectionStatus } from '../types/ndc';
import { CONNECTION_STATUS_LABELS } from '../utils/esp32Logic';

interface StatusBadgeProps {
  status: ConnectionStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const label = CONNECTION_STATUS_LABELS[status];

  const toneClass = (() => {
    switch (status) {
      case 'connected':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'connecting':
        return 'text-[#3E68BA] dark:text-[#5B8DEF]';
      case 'unsupportedFirmware':
        return 'text-amber-600 dark:text-amber-400';
      case 'connectionFailed':
      case 'deviceUnavailable':
        return 'text-red-600 dark:text-red-400';
      case 'disconnected':
      default:
        return 'text-slate-500 dark:text-slate-400';
    }
  })();

  const icon = (() => {
    const size = compact ? 14 : 16;
    switch (status) {
      case 'connected':
        return <CheckCircle2 size={size} aria-hidden="true" />;
      case 'connecting':
        return <RefreshCw size={size} className="animate-spin" aria-hidden="true" />;
      case 'unsupportedFirmware':
        return <AlertTriangle size={size} aria-hidden="true" />;
      case 'connectionFailed':
      case 'deviceUnavailable':
        return <WifiOff size={size} aria-hidden="true" />;
      case 'disconnected':
      default:
        return <Link2Off size={size} aria-hidden="true" />;
    }
  })();

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        compact ? 'text-xs' : 'text-sm'
      } ${toneClass}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
