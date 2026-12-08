import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../core/utils/color_utils.dart';
import '../../models/lighting_state.dart';
import '../../services/device_manager.dart';
import '../../theme/ndc_colors.dart';
import '../../theme/ndc_spacing.dart';
import '../../theme/ndc_typography.dart';
import '../../widgets/empty_state_panel.dart';
import '../../widgets/industrial_panel.dart';
import '../../widgets/status_indicator.dart';

class DashboardScreen extends StatelessWidget {
  final ValueChanged<int> onNavigate;

  const DashboardScreen({super.key, required this.onNavigate});

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final theme = Theme.of(context);
    final active = manager.activeDevice;
    final connected = manager.connectionStatus.isConnected;
    final status = manager.dockStatus;

    return ListView(
      padding: const EdgeInsets.all(NdcSpacing.md),
      children: [
        // Branding & System Connection Summary
        IndustrialPanel(
          title: 'NDC — Nexus Dock Control',
          trailing: StatusIndicator(status: manager.connectionStatus),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                active != null
                    ? 'Active Target: ${active.name} (${active.host}:${active.port})'
                    : 'No ESP32 dock or independent controller selected.',
                style: theme.textTheme.bodyLarge,
              ),
              const SizedBox(height: NdcSpacing.sm),
              Wrap(
                spacing: 24,
                runSpacing: 8,
                children: [
                  _MetricItem(
                    label: 'Dock State',
                    value: connected ? 'Online' : 'Offline',
                  ),
                  _MetricItem(
                    label: 'ESP32 Firmware',
                    value: status?.firmware ?? active?.firmwareVersion ?? 'Unavailable',
                  ),
                  _MetricItem(
                    label: 'Round-Trip',
                    value: manager.lastLatencyMs != null
                        ? '${manager.lastLatencyMs} ms'
                        : '—',
                  ),
                ],
              ),
              const SizedBox(height: NdcSpacing.md),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  if (active == null)
                    FilledButton.icon(
                      onPressed: () => onNavigate(3),
                      icon: const Icon(Icons.add),
                      label: const Text('Add ESP32 Device'),
                    )
                  else if (connected)
                    OutlinedButton.icon(
                      onPressed: manager.disconnect,
                      icon: const Icon(Icons.link_off),
                      label: const Text('Disconnect'),
                    )
                  else
                    FilledButton.icon(
                      onPressed: manager.connectionStatus.isBusy
                          ? null
                          : () => manager.connectToDevice(active.id),
                      icon: const Icon(Icons.link),
                      label: Text(
                        manager.connectionStatus.isBusy ? 'Connecting...' : 'Connect',
                      ),
                    ),
                  OutlinedButton(
                    onPressed: () => onNavigate(4),
                    child: const Text('Dock Hardware'),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Quick Lighting Controls
        IndustrialPanel(
          title: 'Quick Lighting Control',
          trailing: Text(
            connected
                ? ColorUtils.toHex(manager.red, manager.green, manager.blue)
                : 'Disconnected',
            style: NdcTypography.mono(
              connected ? NdcColors.accent : NdcColors.statusOffline,
            ),
          ),
          child: connected
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Strip Power'),
                        Switch(
                          value: manager.ledPower,
                          onChanged: manager.lightingSyncPending
                              ? null
                              : (val) {
                                  if (manager.settings.hapticFeedbackEnabled) {
                                    HapticFeedback.selectionClick();
                                  }
                                  manager.applyLighting(power: val);
                                },
                        ),
                      ],
                    ),
                    const SizedBox(height: NdcSpacing.sm),
                    Text('Brightness: ${manager.brightness}%'),
                    Slider(
                      value: manager.brightness.toDouble(),
                      min: 0,
                      max: 100,
                      divisions: 20,
                      onChanged: manager.lightingSyncPending
                          ? null
                          : (val) => manager.applyLighting(brightness: val.round()),
                    ),
                    const SizedBox(height: NdcSpacing.sm),
                    const Text('Quick Scenes'),
                    const SizedBox(height: NdcSpacing.sm),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final scene in LightingScene.values)
                          ChoiceChip(
                            label: Text(scene.label),
                            selected: manager.activeScene == scene.apiValue,
                            onSelected: (_) => manager.applyScene(scene),
                          ),
                      ],
                    ),
                  ],
                )
              : EmptyStatePanel(
                  icon: Icons.lightbulb_outline,
                  title: 'Lighting Unavailable',
                  message:
                      'Connect an ESP32 controller to adjust RGB channels, brightness, and hardware scenes.',
                  actionLabel: 'Open Lighting',
                  onAction: () => onNavigate(1),
                ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Recently Used / Saved Devices
        IndustrialPanel(
          title: 'Saved Devices',
          trailing: TextButton(
            onPressed: () => onNavigate(3),
            child: const Text('Manage'),
          ),
          child: manager.devices.isEmpty
              ? EmptyStatePanel(
                  icon: Icons.devices_other,
                  title: 'No Saved Devices',
                  message:
                      'Add your NEXUS ESP32 dock (default 192.168.4.1) or an independent controller.',
                  actionLabel: 'Add Device',
                  onAction: () => onNavigate(3),
                )
              : Column(
                  children: [
                    for (final device in manager.devices.take(4))
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.memory),
                        title: Text(device.name),
                        subtitle: Text(
                          '${device.category.label} · ${device.host}:${device.port}',
                          style: NdcTypography.mono(
                            theme.textTheme.bodyMedium!.color!,
                            size: 12,
                          ),
                        ),
                        trailing: manager.activeDevice?.id == device.id && connected
                            ? const StatusIndicator(
                                status: ConnectionStatus.connected,
                                compact: true,
                              )
                            : OutlinedButton(
                                onPressed: () => manager.connectToDevice(device.id),
                                child: const Text('Connect'),
                              ),
                      ),
                  ],
                ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Shortcuts
        IndustrialPanel(
          title: 'System Shortcuts',
          child: Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              OutlinedButton.icon(
                onPressed: () => onNavigate(1),
                icon: const Icon(Icons.palette_outlined),
                label: const Text('Lighting'),
              ),
              OutlinedButton.icon(
                onPressed: () => onNavigate(2),
                icon: const Icon(Icons.graphic_eq),
                label: const Text('Audio Targets'),
              ),
              OutlinedButton.icon(
                onPressed: () => onNavigate(4),
                icon: const Icon(Icons.developer_board),
                label: const Text('Dock Control'),
              ),
              OutlinedButton.icon(
                onPressed: () => onNavigate(5),
                icon: const Icon(Icons.tune),
                label: const Text('Settings'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _MetricItem extends StatelessWidget {
  final String label;
  final String value;

  const _MetricItem({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: theme.textTheme.labelMedium),
        const SizedBox(height: 2),
        Text(value, style: NdcTypography.mono(theme.colorScheme.onSurface, size: 14)),
      ],
    );
  }
}
