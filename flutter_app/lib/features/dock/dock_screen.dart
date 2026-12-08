import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/hardware_pins.dart';
import '../../services/device_manager.dart';
import '../../theme/ndc_colors.dart';
import '../../theme/ndc_spacing.dart';
import '../../theme/ndc_typography.dart';
import '../../widgets/industrial_panel.dart';
import '../../widgets/status_indicator.dart';

class DockScreen extends StatefulWidget {
  const DockScreen({super.key});

  @override
  State<DockScreen> createState() => _DockScreenState();
}

class _DockScreenState extends State<DockScreen> {
  String? _hardwareTestNote;

  String _formatUptime(int seconds) {
    final d = Duration(seconds: seconds);
    final h = d.inHours;
    final m = d.inMinutes.remainder(60);
    final s = d.inSeconds.remainder(60);
    return '${h}h ${m}m ${s}s';
  }

  Future<void> _runHardwareTest(DeviceManager manager, String component) async {
    final res = await manager.testDockHardware(component);
    if (!mounted) return;
    setState(() {
      _hardwareTestNote = res.success
          ? 'Test command acknowledged by $component (${res.latencyMs ?? 0}ms).'
          : 'Test failed for $component: ${res.errorMessage}';
    });
  }

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final connected = manager.connectionStatus.isConnected;
    final status = manager.dockStatus;
    final theme = Theme.of(context);

    return ListView(
      padding: const EdgeInsets.all(NdcSpacing.md),
      children: [
        IndustrialPanel(
          title: 'NEXUS Dock Telemetry',
          trailing: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              StatusIndicator(status: manager.connectionStatus, compact: true),
              const SizedBox(width: 8),
              IconButton(
                tooltip: 'Refresh dock telemetry',
                onPressed: manager.activeDevice == null ? null : manager.refreshStatus,
                icon: const Icon(Icons.refresh),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _TelemetryRow(
                label: 'Controller Board',
                value: NexusHardwarePins.mcuBoard,
              ),
              _TelemetryRow(
                label: 'Firmware Version',
                value: connected ? (status?.firmware ?? 'Unreported') : 'Disconnected',
              ),
              _TelemetryRow(
                label: 'IP Address',
                value: connected
                    ? (status?.ip ?? manager.activeDevice?.host ?? '—')
                    : '—',
              ),
              _TelemetryRow(
                label: 'Uptime',
                value: connected && status != null
                    ? _formatUptime(status.uptimeSeconds)
                    : '—',
              ),
              _TelemetryRow(
                label: 'WS2812B LED Strip',
                value: connected
                    ? (manager.ledPower ? 'Active (${manager.brightness}%)' : 'Standby')
                    : 'Unavailable',
              ),
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Hardware Subsystems reported by firmware
        IndustrialPanel(
          title: 'Subsystem Availability',
          child: Column(
            children: [
              _HardwareRow(
                name: '0.96" SSD1306 I2C OLED',
                pins: 'SDA GPIO 21 · SCL GPIO 22',
                available: connected ? status?.hardware.oled : null,
                onTest: connected
                    ? () => _runHardwareTest(manager, 'oled')
                    : null,
              ),
              const Divider(height: 20),
              _HardwareRow(
                name: 'Rotary Encoder',
                pins: 'CLK GPIO 18 · DT GPIO 19 · SW GPIO 33',
                available: connected ? status?.hardware.encoder : null,
                onTest: connected
                    ? () => _runHardwareTest(manager, 'encoder')
                    : null,
              ),
              const Divider(height: 20),
              _HardwareRow(
                name: 'Capacitive Touch Inputs (x4)',
                pins: 'GPIO 25, 26, 27, 32',
                available: connected ? status?.hardware.touch : null,
                onTest: connected
                    ? () => _runHardwareTest(manager, 'touch')
                    : null,
              ),
              const Divider(height: 20),
              _HardwareRow(
                name: 'WS2812B Addressable Strip',
                pins: 'DATA GPIO 23',
                available: connected ? (status?.hardware.ledStrip ?? true) : null,
                onTest: connected
                    ? () => _runHardwareTest(manager, 'led')
                    : null,
              ),
              if (_hardwareTestNote != null) ...[
                const SizedBox(height: NdcSpacing.md),
                Text(_hardwareTestNote!, style: theme.textTheme.bodyMedium),
              ],
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Pinout Reference Table
        IndustrialPanel(
          title: 'Planned ESP32 GPIO Pinout',
          child: Column(
            children: [
              for (final pin in NexusHardwarePins.pinout)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Row(
                    children: [
                      SizedBox(
                        width: 76,
                        child: Text(
                          'GPIO ${pin.gpio}',
                          style: NdcTypography.mono(NdcColors.accent, size: 12),
                        ),
                      ),
                      Expanded(
                        child: Text(
                          '${pin.signal} · ${pin.component}',
                          style: theme.textTheme.bodyMedium,
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _TelemetryRow extends StatelessWidget {
  final String label;
  final String value;

  const _TelemetryRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: theme.textTheme.bodyMedium),
          Text(value, style: NdcTypography.mono(theme.colorScheme.onSurface)),
        ],
      ),
    );
  }
}

class _HardwareRow extends StatelessWidget {
  final String name;
  final String pins;
  final bool? available;
  final VoidCallback? onTest;

  const _HardwareRow({
    required this.name,
    required this.pins,
    required this.available,
    this.onTest,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final (String stateText, Color color) = switch (available) {
      true => ('Installed & Ready', NdcColors.statusNominal),
      false => ('Not Detected / Disabled', NdcColors.statusWarning),
      null => ('Unreported (Disconnected)', NdcColors.statusOffline),
    };

    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(name, style: theme.textTheme.titleMedium),
              const SizedBox(height: 2),
              Text(
                pins,
                style: NdcTypography.mono(theme.textTheme.bodyMedium!.color!, size: 12),
              ),
              const SizedBox(height: 2),
              Text(stateText, style: TextStyle(fontSize: 12, color: color)),
            ],
          ),
        ),
        OutlinedButton(
          onPressed: onTest,
          child: const Text('Test'),
        ),
      ],
    );
  }
}
