import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/api_constants.dart';
import '../../core/utils/ip_validator.dart';
import '../../models/device_model.dart';
import '../../services/device_manager.dart';
import '../../theme/ndc_colors.dart';
import '../../theme/ndc_spacing.dart';
import '../../theme/ndc_typography.dart';
import '../../widgets/empty_state_panel.dart';
import '../../widgets/industrial_panel.dart';
import '../../widgets/status_indicator.dart';

class DevicesScreen extends StatelessWidget {
  const DevicesScreen({super.key});

  Future<void> _openDeviceEditor(
    BuildContext context, {
    ManagedDevice? existing,
  }) async {
    final nameCtrl = TextEditingController(text: existing?.name ?? 'NEXUS Desk Dock');
    final hostCtrl = TextEditingController(
      text: existing?.host ?? ApiConstants.defaultHost,
    );
    final portCtrl = TextEditingController(
      text: (existing?.port ?? ApiConstants.defaultPort).toString(),
    );
    var category = existing?.category ?? DeviceCategory.esp32;
    final formKey = GlobalKey<FormState>();
    String? testMessage;
    bool testOk = false;
    bool testing = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: Text(existing == null ? 'Add Hardware Device' : 'Edit Device'),
          content: Form(
            key: formKey,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextFormField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(labelText: 'Device Name'),
                    validator: (v) =>
                        (v == null || v.trim().isEmpty) ? 'Enter a device name' : null,
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<DeviceCategory>(
                    value: category,
                    decoration: const InputDecoration(labelText: 'Device Category'),
                    items: [
                      for (final cat in DeviceCategory.values)
                        DropdownMenuItem(value: cat, child: Text(cat.label)),
                    ],
                    onChanged: (v) {
                      if (v != null) setState(() => category = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: hostCtrl,
                    decoration: const InputDecoration(
                      labelText: 'IP Address / Host',
                      hintText: '192.168.4.1',
                    ),
                    validator: IpValidator.validateHost,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: portCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Port'),
                    validator: IpValidator.validatePort,
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: testing
                        ? null
                        : () async {
                            if (!formKey.currentState!.validate()) return;
                            setState(() {
                              testing = true;
                              testMessage = null;
                            });
                            final res = await context
                                .read<DeviceManager>()
                                .testConnection(
                                  host: hostCtrl.text.trim(),
                                  port: int.parse(portCtrl.text.trim()),
                                );
                            setState(() {
                              testing = false;
                              testOk = res.success;
                              testMessage = res.success
                                  ? 'Verified: ${res.data?.device} (${res.data?.firmware}) · ${res.latencyMs}ms'
                                  : '${res.status.label}: ${res.errorMessage}';
                            });
                          },
                    icon: testing
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.network_check),
                    label: Text(testing ? 'Testing...' : 'Test Connection'),
                  ),
                  if (testMessage != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      testMessage!,
                      style: TextStyle(
                        fontSize: 12,
                        color: testOk
                            ? NdcColors.statusNominal
                            : NdcColors.statusError,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () async {
                if (!formKey.currentState!.validate()) return;
                final manager = context.read<DeviceManager>();
                final device = ManagedDevice(
                  id: existing?.id ?? 'dev_${DateTime.now().millisecondsSinceEpoch}',
                  name: nameCtrl.text.trim(),
                  category: category,
                  host: hostCtrl.text.trim(),
                  port: int.parse(portCtrl.text.trim()),
                  firmwareVersion: existing?.firmwareVersion,
                  lastSeenAt: existing?.lastSeenAt,
                );
                if (existing == null) {
                  await manager.addDevice(device);
                } else {
                  await manager.updateDevice(device);
                }
                if (ctx.mounted) Navigator.of(ctx).pop();
              },
              child: const Text('Save Device'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final theme = Theme.of(context);

    return ListView(
      padding: const EdgeInsets.all(NdcSpacing.md),
      children: [
        IndustrialPanel(
          title: 'Device Registry',
          trailing: FilledButton.icon(
            onPressed: () => _openDeviceEditor(context),
            icon: const Icon(Icons.add),
            label: const Text('Add Device'),
          ),
          child: Text(
            'Manage ESP32 docks, standalone LED controllers, network devices, and custom hardware integrations.',
            style: theme.textTheme.bodyMedium,
          ),
        ),
        const SizedBox(height: NdcSpacing.md),
        if (manager.devices.isEmpty)
          EmptyStatePanel(
            icon: Icons.devices,
            title: 'No Devices Registered',
            message:
                'Add your first ESP32 device. Default access point address is 192.168.4.1 on port 80.',
            actionLabel: 'Add ESP32 Device',
            onAction: () => _openDeviceEditor(context),
          )
        else
          for (final device in manager.devices) ...[
            Builder(
              builder: (context) {
                final isSelected = manager.activeDevice?.id == device.id;
                final status = isSelected
                    ? manager.connectionStatus
                    : ConnectionStatus.disconnected;
                return IndustrialPanel(
                  title: device.name,
                  trailing: StatusIndicator(status: status, compact: true),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${device.category.label} · ${device.host}:${device.port}',
                        style: NdcTypography.mono(theme.colorScheme.onSurface, size: 13),
                      ),
                      if (device.firmwareVersion != null) ...[
                        const SizedBox(height: 4),
                        Text(
                          'Last verified firmware: ${device.firmwareVersion}',
                          style: theme.textTheme.bodyMedium,
                        ),
                      ],
                      const SizedBox(height: NdcSpacing.md),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          if (isSelected && status.isConnected)
                            OutlinedButton.icon(
                              onPressed: manager.disconnect,
                              icon: const Icon(Icons.link_off),
                              label: const Text('Disconnect'),
                            )
                          else
                            FilledButton.icon(
                              onPressed: status.isBusy
                                  ? null
                                  : () => manager.connectToDevice(device.id),
                              icon: const Icon(Icons.link),
                              label: Text(status.isBusy ? 'Connecting...' : 'Connect'),
                            ),
                          OutlinedButton.icon(
                            onPressed: () =>
                                _openDeviceEditor(context, existing: device),
                            icon: const Icon(Icons.edit_outlined),
                            label: const Text('Edit'),
                          ),
                          OutlinedButton.icon(
                            onPressed: () async {
                              final ok = await showConfirmDialog(
                                context,
                                title: 'Remove Device',
                                message:
                                    'Remove "${device.name}" (${device.host}) from saved devices?',
                                confirmLabel: 'Remove',
                                destructive: true,
                              );
                              if (ok && context.mounted) {
                                await manager.removeDevice(device.id);
                              }
                            },
                            icon: const Icon(Icons.delete_outline),
                            label: const Text('Remove'),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              },
            ),
            const SizedBox(height: NdcSpacing.md),
          ],
      ],
    );
  }
}
