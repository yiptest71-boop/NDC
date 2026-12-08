import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../core/utils/color_utils.dart';
import '../../models/lighting_state.dart';
import '../../services/device_manager.dart';
import '../../theme/ndc_colors.dart';
import '../../theme/ndc_spacing.dart';
import '../../theme/ndc_typography.dart';
import '../../widgets/industrial_panel.dart';

class LightingScreen extends StatefulWidget {
  const LightingScreen({super.key});

  @override
  State<LightingScreen> createState() => _LightingScreenState();
}

class _LightingScreenState extends State<LightingScreen> {
  final TextEditingController _hexController = TextEditingController();
  String? _hexError;

  @override
  void dispose() {
    _hexController.dispose();
    super.dispose();
  }

  void _syncHexField(int r, int g, int b) {
    final hex = ColorUtils.toHex(r, g, b);
    if (_hexController.text != hex) {
      _hexController.text = hex;
    }
  }

  Future<void> _saveCustomPreset(DeviceManager manager) async {
    final nameController = TextEditingController();
    final saved = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Save Color Preset'),
        content: TextField(
          controller: nameController,
          decoration: const InputDecoration(
            labelText: 'Preset Name',
            hintText: 'e.g. Late Night Slate',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(nameController.text.trim()),
            child: const Text('Save'),
          ),
        ],
      ),
    );
    if (saved != null && saved.isNotEmpty) {
      await manager.addColorPreset(
        SavedColorPreset(
          id: 'preset_${DateTime.now().millisecondsSinceEpoch}',
          name: saved,
          r: manager.red,
          g: manager.green,
          b: manager.blue,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final manager = context.watch<DeviceManager>();
    final connected = manager.connectionStatus.isConnected;
    final previewColor = ColorUtils.fromRgb(manager.red, manager.green, manager.blue);
    _syncHexField(manager.red, manager.green, manager.blue);

    return ListView(
      padding: const EdgeInsets.all(NdcSpacing.md),
      children: [
        if (!connected)
          Card(
            color: NdcColors.statusWarning.withValues(alpha: 0.12),
            child: const Padding(
              padding: EdgeInsets.all(NdcSpacing.md),
              child: Row(
                children: [
                  Icon(Icons.link_off, color: NdcColors.statusWarning),
                  SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Controller disconnected. Connect an ESP32 in Devices before sending LED commands.',
                    ),
                  ),
                ],
              ),
            ),
          ),
        if (!connected) const SizedBox(height: NdcSpacing.md),

        // Live Preview & Power
        IndustrialPanel(
          title: 'WS2812B Output Preview',
          trailing: Switch(
            value: manager.ledPower,
            onChanged: !connected || manager.lightingSyncPending
                ? null
                : (val) {
                    if (manager.settings.hapticFeedbackEnabled) {
                      HapticFeedback.selectionClick();
                    }
                    manager.applyLighting(power: val);
                  },
          ),
          child: Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: manager.ledPower ? previewColor : Colors.black26,
                  borderRadius: BorderRadius.circular(NdcSpacing.radiusSm),
                  border: Border.all(color: Theme.of(context).colorScheme.outline),
                ),
              ),
              const SizedBox(width: NdcSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      connected
                          ? (manager.ledPower ? 'Active Output' : 'Powered Off')
                          : 'Disconnected (No Hardware State)',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'RGB(${manager.red}, ${manager.green}, ${manager.blue}) · ${manager.brightness}% · ${manager.effect.label}',
                      style: NdcTypography.mono(
                        Theme.of(context).textTheme.bodyMedium!.color!,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // RGB + HEX + Brightness
        IndustrialPanel(
          title: 'Color & Brightness',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _ChannelSlider(
                label: 'Red',
                value: manager.red,
                enabled: connected,
                onChanged: (v) => manager.applyLighting(r: v, power: true),
              ),
              _ChannelSlider(
                label: 'Green',
                value: manager.green,
                enabled: connected,
                onChanged: (v) => manager.applyLighting(g: v, power: true),
              ),
              _ChannelSlider(
                label: 'Blue',
                value: manager.blue,
                enabled: connected,
                onChanged: (v) => manager.applyLighting(b: v, power: true),
              ),
              const Divider(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Brightness'),
                  Text('${manager.brightness}%', style: NdcTypography.mono(NdcColors.accent)),
                ],
              ),
              Slider(
                value: manager.brightness.toDouble(),
                min: 0,
                max: 100,
                divisions: 20,
                onChanged: !connected
                    ? null
                    : (v) => manager.applyLighting(brightness: v.round()),
              ),
              const SizedBox(height: NdcSpacing.sm),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _hexController,
                      enabled: connected,
                      decoration: InputDecoration(
                        labelText: 'HEX Color',
                        errorText: _hexError,
                        hintText: '#8AAFC8',
                      ),
                      textCapitalization: TextCapitalization.characters,
                      onSubmitted: (val) {
                        final parsed = ColorUtils.parseHex(val);
                        if (parsed == null) {
                          setState(() => _hexError = 'Use #RRGGBB format');
                          return;
                        }
                        setState(() => _hexError = null);
                        manager.applyLighting(
                          r: parsed.r,
                          g: parsed.g,
                          b: parsed.b,
                          power: true,
                        );
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  FilledButton(
                    onPressed: !connected
                        ? null
                        : () {
                            final parsed = ColorUtils.parseHex(_hexController.text);
                            if (parsed == null) {
                              setState(() => _hexError = 'Use #RRGGBB format');
                              return;
                            }
                            setState(() => _hexError = null);
                            manager.applyLighting(
                              r: parsed.r,
                              g: parsed.g,
                              b: parsed.b,
                              power: true,
                            );
                          },
                    child: const Text('Apply HEX'),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Effects & Speed
        IndustrialPanel(
          title: 'Effects',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final fx in LightingEffect.values)
                    ChoiceChip(
                      label: Text(fx.label),
                      selected: manager.effect == fx,
                      onSelected: !connected
                          ? null
                          : (_) => manager.applyEffect(fx),
                    ),
                ],
              ),
              if (manager.effect.supportsSpeed) ...[
                const SizedBox(height: NdcSpacing.md),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Effect Speed'),
                    Text('${manager.effectSpeed}%', style: NdcTypography.mono(NdcColors.accent)),
                  ],
                ),
                Slider(
                  value: manager.effectSpeed.toDouble(),
                  min: 1,
                  max: 100,
                  onChanged: !connected
                      ? null
                      : (v) => manager.applyEffect(manager.effect, speed: v.round()),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Scenes
        IndustrialPanel(
          title: 'Scene Presets',
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final scene in LightingScene.values)
                ChoiceChip(
                  label: Text(scene.label),
                  selected: manager.activeScene == scene.apiValue,
                  onSelected: !connected ? null : (_) => manager.applyScene(scene),
                ),
            ],
          ),
        ),
        const SizedBox(height: NdcSpacing.md),

        // Saved Color Presets
        IndustrialPanel(
          title: 'Saved Color Presets',
          trailing: TextButton.icon(
            onPressed: () => _saveCustomPreset(manager),
            icon: const Icon(Icons.bookmark_add_outlined, size: 18),
            label: const Text('Save Current'),
          ),
          child: Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              for (final preset in manager.colorPresets)
                InputChip(
                  avatar: CircleAvatar(
                    backgroundColor: ColorUtils.fromRgb(preset.r, preset.g, preset.b),
                  ),
                  label: Text(preset.name),
                  onPressed: !connected
                      ? null
                      : () => manager.applyLighting(
                            r: preset.r,
                            g: preset.g,
                            b: preset.b,
                            power: true,
                          ),
                  onDeleted: () => manager.removeColorPreset(preset.id),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ChannelSlider extends StatelessWidget {
  final String label;
  final int value;
  final bool enabled;
  final ValueChanged<int> onChanged;

  const _ChannelSlider({
    required this.label,
    required this.value,
    required this.enabled,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        SizedBox(width: 56, child: Text(label)),
        Expanded(
          child: Slider(
            value: value.toDouble(),
            min: 0,
            max: 255,
            onChanged: enabled ? (v) => onChanged(v.round()) : null,
          ),
        ),
        SizedBox(
          width: 36,
          child: Text(
            '$value',
            textAlign: TextAlign.right,
            style: NdcTypography.mono(Theme.of(context).colorScheme.onSurface),
          ),
        ),
      ],
    );
  }
}
