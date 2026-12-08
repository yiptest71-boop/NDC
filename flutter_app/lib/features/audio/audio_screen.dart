import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/utils/ip_validator.dart';
import '../../models/audio_device.dart';
import '../../services/device_manager.dart';
import '../../theme/ndc_colors.dart';
import '../../theme/ndc_spacing.dart';
import '../../theme/ndc_typography.dart';
import '../../widgets/empty_state_panel.dart';
import '../../widgets/industrial_panel.dart';

class AudioScreen extends StatelessWidget {
  const AudioScreen({super.key});

  Future<void> _showAddAudioTargetDialog(BuildContext context) async {
    final nameCtrl = TextEditingController();
    final hostCtrl = TextEditingController();
    final portCtrl = TextEditingController(text: '9120');
    var selectedType = AudioIntegrationType.windowsCompanion;
    final formKey = GlobalKey<FormState>();

    final created = await showDialog<AudioTargetDevice>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) {
          final needsNetwork =
              selectedType == AudioIntegrationType.windowsCompanion ||
              selectedType == AudioIntegrationType.networkAudio;
          return AlertDialog(
            title: const Text('Configure Audio Target'),
            content: Form(
              key: formKey,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    TextFormField(
                      controller: nameCtrl,
                      decoration: const InputDecoration(labelText: 'Target Name'),
                      validator: (v) =>
                          (v == null || v.trim().isEmpty) ? 'Enter a name' : null,
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<AudioIntegrationType>(
                      value: selectedType,
                      decoration: const InputDecoration(labelText: 'Integration Type'),
                      items: [
                        for (final t in AudioIntegrationType.values)
                          DropdownMenuItem(value: t, child: Text(t.label)),
                      ],
                      onChanged: (v) {
                        if (v != null) setState(() => selectedType = v);
                      },
                    ),
                    if (needsNetwork) ...[
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: hostCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Companion / Endpoint IP',
                          hintText: '192.168.1.25',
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
                onPressed: () {
                  if (!formKey.currentState!.validate()) return;
                  Navigator.of(ctx).pop(
                    AudioTargetDevice(
                      id: 'aud_${DateTime.now().millisecondsSinceEpoch}',
                      name: nameCtrl.text.trim(),
                      integrationType: selectedType,
                      endpointHost: needsNetwork ? hostCtrl.text.trim() : null,
                      endpointPort:
                          needsNetwork ? int.tryParse(portCtrl.text.trim()) : null,
                      lastConnectionState: needsNetwork
                          ? 'Configured · Awaiting companion service'
                          : 'Platform integration standby',
                    ),
                  );
                },
                child: const Text('Add Target'),
              ),
            ],
          );
        },
      ),
    );

    if (created != null && context.mounted) {
      await context.read<DeviceManager>().addAudioTarget(created);
    }
  }

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final theme = Theme.of(context);

    return ListView(
      padding: const EdgeInsets.all(NdcSpacing.md),
      children: [
        IndustrialPanel(
          title: 'Audio Integrations',
          trailing: FilledButton.icon(
            onPressed: () => _showAddAudioTargetDialog(context),
            icon: const Icon(Icons.add),
            label: const Text('Add Target'),
          ),
          child: Text(
            'Controls are rendered strictly by integration capability. Unsupported endpoints display diagnostic status without simulated volume sliders.',
            style: theme.textTheme.bodyMedium,
          ),
        ),
        const SizedBox(height: NdcSpacing.md),
        if (manager.audioTargets.isEmpty)
          EmptyStatePanel(
            icon: Icons.graphic_eq,
            title: 'No Audio Targets Configured',
            message:
                'Add a Windows Companion service, Android audio session, Bluetooth target, or network audio endpoint.',
            actionLabel: 'Add Audio Target',
            onAction: () => _showAddAudioTargetDialog(context),
          )
        else
          for (final target in manager.audioTargets) ...[
            IndustrialPanel(
              title: target.name,
              trailing: IconButton(
                tooltip: 'Remove audio target',
                icon: const Icon(Icons.delete_outline),
                onPressed: () async {
                  final ok = await showConfirmDialog(
                    context,
                    title: 'Remove Audio Target',
                    message: 'Remove "${target.name}" from configured audio targets?',
                    confirmLabel: 'Remove',
                    destructive: true,
                  );
                  if (ok && context.mounted) {
                    await manager.removeAudioTarget(target.id);
                  }
                },
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Integration: ${target.integrationType.label}',
                    style: theme.textTheme.bodyMedium,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'State: ${target.lastConnectionState}',
                    style: NdcTypography.mono(
                      target.isConnected
                          ? NdcColors.statusNominal
                          : NdcColors.statusOffline,
                      size: 12,
                    ),
                  ),
                  if (target.endpointHost != null) ...[
                    const SizedBox(height: 4),
                    Text(
                      'Endpoint: ${target.endpointHost}:${target.endpointPort ?? 9120}',
                      style: NdcTypography.mono(theme.colorScheme.onSurface, size: 12),
                    ),
                  ],
                  const SizedBox(height: NdcSpacing.md),
                  Text(
                    'Supported Controls: ${target.supportedControls.map((c) => c.label).join(' · ')}',
                    style: theme.textTheme.labelMedium,
                  ),
                  const SizedBox(height: NdcSpacing.sm),
                  if (!target.isConnected)
                    Text(
                      'Live controls remain disabled until the integration endpoint responds.',
                      style: theme.textTheme.bodyMedium,
                    ),
                ],
              ),
            ),
            const SizedBox(height: NdcSpacing.md),
          ],
      ],
    );
  }
}
