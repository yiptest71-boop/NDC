import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/api_constants.dart';
import '../../models/app_settings.dart';
import '../../services/device_manager.dart';
import '../../theme/ndc_colors.dart';
import '../../theme/ndc_spacing.dart';
import '../../theme/ndc_typography.dart';
import '../../widgets/empty_state_panel.dart';
import '../../widgets/industrial_panel.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  String? _diagResult;
  bool _diagRunning = false;

  Future<void> _runDiagnostics(DeviceManager manager) async {
    final device = manager.activeDevice;
    final host = device?.host ?? ApiConstants.defaultHost;
    final port = device?.port ?? ApiConstants.defaultPort;

    setState(() {
      _diagRunning = true;
      _diagResult = null;
    });

    final res = await manager.testConnection(host: host, port: port);
    if (!mounted) return;
    setState(() {
      _diagRunning = false;
      _diagResult = res.success
          ? 'OK · $host:$port · ${res.data?.device} v${res.data?.firmware} · ${res.latencyMs}ms'
          : 'FAILED (${res.status.label}) · $host:$port · ${res.errorMessage}';
    });
  }

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final settings = manager.settings;
    final theme = Theme.of(context);

    return ListView(
      padding: const EdgeInsets.all(NdcSpacing.md),
      children: [
        // Appearance
        IndustrialPanel(
          title: 'Appearance',
          child: DropdownButtonFormField<AppThemePreference>(
            value: settings.themePreference,
            decoration: const InputDecoration(labelText: 'Theme Mode'),
            items: [
              for (final pref in AppThemePreference.values)
                DropdownMenuItem(value: pref, child: Text(pref.label)),
            ],
            onChanged: (val) {
              if (val != null) {
                manager.updateSettings(settings.copyWith(themePreference: val));
              }
            },
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Connection & Network Config
        IndustrialPanel(
          title: 'Network & Connection Behaviour',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Auto-reconnect to last device on launch'),
                value: settings.autoReconnectOnLaunch,
                onChanged: (val) => manager.updateSettings(
                  settings.copyWith(autoReconnectOnLaunch: val),
                ),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Haptic feedback on tactile controls'),
                value: settings.hapticFeedbackEnabled,
                onChanged: (val) => manager.updateSettings(
                  settings.copyWith(hapticFeedbackEnabled: val),
                ),
              ),
              const SizedBox(height: NdcSpacing.sm),
              Text(
                'Request Timeout: ${settings.requestTimeoutMs} ms',
                style: NdcTypography.mono(theme.colorScheme.onSurface),
              ),
              Slider(
                value: settings.requestTimeoutMs.toDouble(),
                min: 1500,
                max: 10000,
                divisions: 17,
                onChanged: (v) => manager.updateSettings(
                  settings.copyWith(requestTimeoutMs: v.round()),
                ),
              ),
              Text(
                'Retry Attempts: ${settings.retryCount}',
                style: NdcTypography.mono(theme.colorScheme.onSurface),
              ),
              Slider(
                value: settings.retryCount.toDouble(),
                min: 0,
                max: 5,
                divisions: 5,
                onChanged: (v) => manager.updateSettings(
                  settings.copyWith(retryCount: v.round()),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Connection Diagnostics
        IndustrialPanel(
          title: 'Connection Diagnostics',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Probes GET ${ApiConstants.statusPath} against the active device (or default ${ApiConstants.defaultHost}).',
                style: theme.textTheme.bodyMedium,
              ),
              const SizedBox(height: NdcSpacing.md),
              FilledButton.icon(
                onPressed: _diagRunning ? null : () => _runDiagnostics(manager),
                icon: const Icon(Icons.network_ping),
                label: Text(_diagRunning ? 'Running...' : 'Run Endpoint Diagnostic'),
              ),
              if (_diagResult != null) ...[
                const SizedBox(height: NdcSpacing.md),
                Text(
                  _diagResult!,
                  style: NdcTypography.mono(
                    _diagResult!.startsWith('OK')
                        ? NdcColors.statusNominal
                        : NdcColors.statusError,
                    size: 12,
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Firmware & API Compatibility + About
        IndustrialPanel(
          title: 'About NDC & Firmware Compatibility',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Application: NDC — Nexus Dock Control v1.0.0', style: theme.textTheme.bodyLarge),
              const SizedBox(height: 4),
              Text('Package ID: com.nexus.dockcontrol', style: NdcTypography.mono(theme.textTheme.bodyMedium!.color!, size: 12)),
              const SizedBox(height: 8),
              Text(
                'Expected Firmware REST Contract: GET /api/status, POST /api/led, POST /api/effect, POST /api/scene, POST /api/hardware/test.',
                style: theme.textTheme.bodyMedium,
              ),
              const SizedBox(height: NdcSpacing.md),
              OutlinedButton.icon(
                onPressed: () async {
                  final ok = await showConfirmDialog(
                    context,
                    title: 'Clear All Local Settings',
                    message:
                        'This deletes all saved devices, custom presets, audio targets, and preferences from this device.',
                    confirmLabel: 'Clear Storage',
                    destructive: true,
                  );
                  if (ok && context.mounted) {
                    await manager.clearAllLocalData();
                  }
                },
                icon: const Icon(Icons.delete_forever_outlined, color: NdcColors.statusError),
                label: const Text(
                  'Clear Local Settings',
                  style: TextStyle(color: NdcColors.statusError),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
