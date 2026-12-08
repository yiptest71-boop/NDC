import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/app_settings.dart';
import '../models/audio_device.dart';
import '../models/device_model.dart';
import '../models/lighting_state.dart';

class StorageService {
  static const String _devicesKey = 'ndc_saved_devices_v1';
  static const String _lastDeviceIdKey = 'ndc_last_device_id_v1';
  static const String _settingsKey = 'ndc_app_settings_v1';
  static const String _colorPresetsKey = 'ndc_color_presets_v1';
  static const String _customScenesKey = 'ndc_custom_scenes_v1';
  static const String _audioTargetsKey = 'ndc_audio_targets_v1';

  Future<SharedPreferences> get _prefs => SharedPreferences.getInstance();

  Future<List<ManagedDevice>> loadDevices() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_devicesKey);
    if (raw == null || raw.isEmpty) return [];
    try {
      final decoded = jsonDecode(raw) as List<dynamic>;
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(ManagedDevice.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> saveDevices(List<ManagedDevice> devices) async {
    final prefs = await _prefs;
    await prefs.setString(
      _devicesKey,
      jsonEncode(devices.map((d) => d.toJson()).toList()),
    );
  }

  Future<String?> loadLastSelectedDeviceId() async {
    final prefs = await _prefs;
    return prefs.getString(_lastDeviceIdKey);
  }

  Future<void> saveLastSelectedDeviceId(String? id) async {
    final prefs = await _prefs;
    if (id == null) {
      await prefs.remove(_lastDeviceIdKey);
    } else {
      await prefs.setString(_lastDeviceIdKey, id);
    }
  }

  Future<AppSettings> loadSettings() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_settingsKey);
    if (raw == null || raw.isEmpty) return const AppSettings();
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, dynamic>) {
        return AppSettings.fromJson(decoded);
      }
      return const AppSettings();
    } catch (_) {
      return const AppSettings();
    }
  }

  Future<void> saveSettings(AppSettings settings) async {
    final prefs = await _prefs;
    await prefs.setString(_settingsKey, jsonEncode(settings.toJson()));
  }

  Future<List<SavedColorPreset>> loadColorPresets() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_colorPresetsKey);
    if (raw == null || raw.isEmpty) {
      return const [
        SavedColorPreset(id: 'preset_steel', name: 'Steel Blue', r: 91, g: 141, b: 239),
        SavedColorPreset(id: 'preset_ice', name: 'Ice Slate', r: 138, g: 175, b: 200),
        SavedColorPreset(id: 'preset_warm', name: 'Warm Tungsten', r: 224, g: 168, b: 108),
        SavedColorPreset(id: 'preset_neutral', name: 'Studio Neutral', r: 230, g: 234, b: 242),
      ];
    }
    try {
      final decoded = jsonDecode(raw) as List<dynamic>;
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(SavedColorPreset.fromJson)
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<void> saveColorPresets(List<SavedColorPreset> presets) async {
    final prefs = await _prefs;
    await prefs.setString(
      _colorPresetsKey,
      jsonEncode(presets.map((p) => p.toJson()).toList()),
    );
  }

  Future<List<CustomScene>> loadCustomScenes() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_customScenesKey);
    if (raw == null || raw.isEmpty) return [];
    try {
      final decoded = jsonDecode(raw) as List<dynamic>;
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(CustomScene.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> saveCustomScenes(List<CustomScene> scenes) async {
    final prefs = await _prefs;
    await prefs.setString(
      _customScenesKey,
      jsonEncode(scenes.map((s) => s.toJson()).toList()),
    );
  }

  Future<List<AudioTargetDevice>> loadAudioTargets() async {
    final prefs = await _prefs;
    final raw = prefs.getString(_audioTargetsKey);
    if (raw == null || raw.isEmpty) return [];
    try {
      final decoded = jsonDecode(raw) as List<dynamic>;
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(AudioTargetDevice.fromJson)
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> saveAudioTargets(List<AudioTargetDevice> targets) async {
    final prefs = await _prefs;
    await prefs.setString(
      _audioTargetsKey,
      jsonEncode(targets.map((t) => t.toJson()).toList()),
    );
  }

  Future<void> clearAll() async {
    final prefs = await _prefs;
    await prefs.remove(_devicesKey);
    await prefs.remove(_lastDeviceIdKey);
    await prefs.remove(_settingsKey);
    await prefs.remove(_colorPresetsKey);
    await prefs.remove(_customScenesKey);
    await prefs.remove(_audioTargetsKey);
  }
}
