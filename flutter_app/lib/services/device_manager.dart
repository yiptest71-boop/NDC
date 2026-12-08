import 'package:flutter/foundation.dart';
import '../models/app_settings.dart';
import '../models/audio_device.dart';
import '../models/device_model.dart';
import '../models/esp32_status.dart';
import '../models/lighting_state.dart';
import 'esp32_service.dart';
import 'storage_service.dart';

/// Modular integration interface so new hardware classes can be registered
/// without rewriting core device management logic.
abstract interface class DeviceIntegrationAdapter {
  DeviceCategory get category;
  Future<ConnectionStatus> probe(ManagedDevice device);
}

class Esp32IntegrationAdapter implements DeviceIntegrationAdapter {
  final Esp32Service _esp32;

  Esp32IntegrationAdapter(this._esp32);

  @override
  DeviceCategory get category => DeviceCategory.esp32;

  @override
  Future<ConnectionStatus> probe(ManagedDevice device) async {
    final res = await _esp32.fetchStatus(host: device.host, port: device.port);
    return res.status;
  }
}

class DeviceManager extends ChangeNotifier {
  final StorageService _storage;
  final Esp32Service _esp32;

  bool _initialized = false;
  bool get initialized => _initialized;

  AppSettings _settings = const AppSettings();
  AppSettings get settings => _settings;

  List<ManagedDevice> _devices = [];
  List<ManagedDevice> get devices => List.unmodifiable(_devices);

  String? _activeDeviceId;
  ManagedDevice? get activeDevice {
    if (_activeDeviceId == null) return null;
    for (final d in _devices) {
      if (d.id == _activeDeviceId) return d;
    }
    return null;
  }

  ConnectionStatus _connectionStatus = ConnectionStatus.disconnected;
  ConnectionStatus get connectionStatus => _connectionStatus;

  String? _lastError;
  String? get lastError => _lastError;

  int? _lastLatencyMs;
  int? get lastLatencyMs => _lastLatencyMs;

  Esp32Status? _dockStatus;
  Esp32Status? get dockStatus => _dockStatus;

  // Lighting state (synced with ESP32 acknowledgments when connected)
  bool _ledPower = false;
  int _r = 138;
  int _g = 175;
  int _b = 200;
  int _brightness = 65;
  LightingEffect _effect = LightingEffect.solid;
  int _effectSpeed = 50;
  String? _activeScene;
  bool _lightingSyncPending = false;

  bool get ledPower => _ledPower;
  int get red => _r;
  int get green => _g;
  int get blue => _b;
  int get brightness => _brightness;
  LightingEffect get effect => _effect;
  int get effectSpeed => _effectSpeed;
  String? get activeScene => _activeScene;
  bool get lightingSyncPending => _lightingSyncPending;

  List<SavedColorPreset> _colorPresets = [];
  List<SavedColorPreset> get colorPresets => List.unmodifiable(_colorPresets);

  List<CustomScene> _customScenes = [];
  List<CustomScene> get customScenes => List.unmodifiable(_customScenes);

  List<AudioTargetDevice> _audioTargets = [];
  List<AudioTargetDevice> get audioTargets => List.unmodifiable(_audioTargets);

  DeviceManager({
    StorageService? storage,
    Esp32Service? esp32,
  })  : _storage = storage ?? StorageService(),
        _esp32 = esp32 ?? Esp32Service();

  Future<void> initialize() async {
    _settings = await _storage.loadSettings();
    _devices = await _storage.loadDevices();
    _activeDeviceId = await _storage.loadLastSelectedDeviceId();
    _colorPresets = await _storage.loadColorPresets();
    _customScenes = await _storage.loadCustomScenes();
    _audioTargets = await _storage.loadAudioTargets();
    _initialized = true;
    notifyListeners();

    if (_settings.autoReconnectOnLaunch && activeDevice != null) {
      await connectToDevice(activeDevice!.id);
    }
  }

  Future<void> updateSettings(AppSettings updated) async {
    _settings = updated;
    await _storage.saveSettings(updated);
    notifyListeners();
  }

  Future<void> addDevice(ManagedDevice device) async {
    _devices = [..._devices, device];
    await _storage.saveDevices(_devices);
    notifyListeners();
  }

  Future<void> updateDevice(ManagedDevice device) async {
    _devices = _devices.map((d) => d.id == device.id ? device : d).toList();
    await _storage.saveDevices(_devices);
    notifyListeners();
  }

  Future<void> removeDevice(String id) async {
    if (_activeDeviceId == id) {
      await disconnect();
      _activeDeviceId = null;
      await _storage.saveLastSelectedDeviceId(null);
    }
    _devices = _devices.where((d) => d.id != id).toList();
    await _storage.saveDevices(_devices);
    notifyListeners();
  }

  Future<Esp32Response<Esp32Status>> testConnection({
    required String host,
    required int port,
  }) {
    return _esp32.fetchStatus(
      host: host,
      port: port,
      scheme: _settings.defaultScheme,
      timeout: Duration(milliseconds: _settings.requestTimeoutMs),
      maxRetries: _settings.retryCount,
    );
  }

  Future<bool> connectToDevice(String deviceId) async {
    final target = _devices.where((d) => d.id == deviceId).firstOrNull;
    if (target == null) return false;

    _activeDeviceId = deviceId;
    await _storage.saveLastSelectedDeviceId(deviceId);

    _connectionStatus = ConnectionStatus.connecting;
    _lastError = null;
    notifyListeners();

    final res = await _esp32.fetchStatus(
      host: target.host,
      port: target.port,
      scheme: _settings.defaultScheme,
      timeout: Duration(milliseconds: _settings.requestTimeoutMs),
      maxRetries: _settings.retryCount,
    );

    _connectionStatus = res.status;
    _lastError = res.errorMessage;
    _lastLatencyMs = res.latencyMs;

    if (res.success && res.data != null) {
      final status = res.data!;
      _dockStatus = status;
      _ledPower = status.led.power;
      _r = status.led.r;
      _g = status.led.g;
      _b = status.led.b;
      _brightness = status.led.brightness;
      _effect = LightingEffect.fromApi(status.led.effect);
      _activeScene = status.led.scene;

      await updateDevice(
        target.copyWith(
          firmwareVersion: status.firmware,
          lastSeenAt: DateTime.now(),
        ),
      );
      return true;
    }

    _dockStatus = null;
    notifyListeners();
    return false;
  }

  Future<void> refreshStatus() async {
    final device = activeDevice;
    if (device == null) return;
    await connectToDevice(device.id);
  }

  Future<void> disconnect() async {
    _connectionStatus = ConnectionStatus.disconnected;
    _dockStatus = null;
    _lastError = null;
    _lastLatencyMs = null;
    notifyListeners();
  }

  Future<bool> applyLighting({
    bool? power,
    int? r,
    int? g,
    int? b,
    int? brightness,
  }) async {
    final device = activeDevice;
    if (device == null || !_connectionStatus.isConnected) {
      _lastError = 'Connect to an ESP32 controller before sending LED commands.';
      notifyListeners();
      return false;
    }

    final nextPower = power ?? _ledPower;
    final nextR = (r ?? _r).clamp(0, 255);
    final nextG = (g ?? _g).clamp(0, 255);
    final nextB = (b ?? _b).clamp(0, 255);
    final nextBrightness = (brightness ?? _brightness).clamp(0, 100);

    _lightingSyncPending = true;
    _lastError = null;
    notifyListeners();

    final res = await _esp32.sendLed(
      host: device.host,
      port: device.port,
      scheme: _settings.defaultScheme,
      power: nextPower,
      r: nextR,
      g: nextG,
      b: nextB,
      brightness: nextBrightness,
      timeout: Duration(milliseconds: _settings.requestTimeoutMs),
    );

    _lightingSyncPending = false;
    if (res.success) {
      _ledPower = nextPower;
      _r = nextR;
      _g = nextG;
      _b = nextB;
      _brightness = nextBrightness;
      _activeScene = null;
      _lastLatencyMs = res.latencyMs;
      notifyListeners();
      return true;
    }

    _connectionStatus = res.status;
    _lastError = res.errorMessage;
    notifyListeners();
    return false;
  }

  Future<bool> applyEffect(LightingEffect nextEffect, {int? speed}) async {
    final device = activeDevice;
    if (device == null || !_connectionStatus.isConnected) {
      _lastError = 'ESP32 is not connected. Effect command not sent.';
      notifyListeners();
      return false;
    }

    _lightingSyncPending = true;
    _lastError = null;
    notifyListeners();

    final res = await _esp32.sendEffect(
      host: device.host,
      port: device.port,
      scheme: _settings.defaultScheme,
      effect: nextEffect.apiValue,
      speed: nextEffect.supportsSpeed ? (speed ?? _effectSpeed) : null,
      timeout: Duration(milliseconds: _settings.requestTimeoutMs),
    );

    _lightingSyncPending = false;
    if (res.success) {
      _effect = nextEffect;
      if (speed != null) _effectSpeed = speed.clamp(1, 100);
      _lastLatencyMs = res.latencyMs;
      notifyListeners();
      return true;
    }

    _connectionStatus = res.status;
    _lastError = res.errorMessage;
    notifyListeners();
    return false;
  }

  Future<bool> applyScene(LightingScene scene) async {
    final device = activeDevice;
    if (device == null || !_connectionStatus.isConnected) {
      _lastError = 'ESP32 is not connected. Scene command not sent.';
      notifyListeners();
      return false;
    }

    _lightingSyncPending = true;
    _lastError = null;
    notifyListeners();

    final res = await _esp32.sendScene(
      host: device.host,
      port: device.port,
      scheme: _settings.defaultScheme,
      scene: scene.apiValue,
      timeout: Duration(milliseconds: _settings.requestTimeoutMs),
    );

    _lightingSyncPending = false;
    if (res.success) {
      _activeScene = scene.apiValue;
      _ledPower = true;
      _r = scene.r;
      _g = scene.g;
      _b = scene.b;
      _brightness = scene.brightness;
      _lastLatencyMs = res.latencyMs;
      notifyListeners();
      return true;
    }

    _connectionStatus = res.status;
    _lastError = res.errorMessage;
    notifyListeners();
    return false;
  }

  Future<void> addColorPreset(SavedColorPreset preset) async {
    _colorPresets = [..._colorPresets, preset];
    await _storage.saveColorPresets(_colorPresets);
    notifyListeners();
  }

  Future<void> removeColorPreset(String id) async {
    _colorPresets = _colorPresets.where((p) => p.id != id).toList();
    await _storage.saveColorPresets(_colorPresets);
    notifyListeners();
  }

  Future<void> addCustomScene(CustomScene scene) async {
    _customScenes = [..._customScenes, scene];
    await _storage.saveCustomScenes(_customScenes);
    notifyListeners();
  }

  Future<void> addAudioTarget(AudioTargetDevice target) async {
    _audioTargets = [..._audioTargets, target];
    await _storage.saveAudioTargets(_audioTargets);
    notifyListeners();
  }

  Future<void> updateAudioTarget(AudioTargetDevice target) async {
    _audioTargets =
        _audioTargets.map((t) => t.id == target.id ? target : t).toList();
    await _storage.saveAudioTargets(_audioTargets);
    notifyListeners();
  }

  Future<void> removeAudioTarget(String id) async {
    _audioTargets = _audioTargets.where((t) => t.id != id).toList();
    await _storage.saveAudioTargets(_audioTargets);
    notifyListeners();
  }

  Future<Esp32Response<void>> testDockHardware(String component) async {
    final device = activeDevice;
    if (device == null || !_connectionStatus.isConnected) {
      return const Esp32Response(
        success: false,
        status: ConnectionStatus.disconnected,
        errorMessage: 'Dock must be connected before testing hardware.',
      );
    }
    return _esp32.testHardwareComponent(
      host: device.host,
      port: device.port,
      scheme: _settings.defaultScheme,
      component: component,
      timeout: Duration(milliseconds: _settings.requestTimeoutMs),
    );
  }

  Future<void> clearAllLocalData() async {
    await disconnect();
    await _storage.clearAll();
    _devices = [];
    _activeDeviceId = null;
    _settings = const AppSettings();
    _colorPresets = await _storage.loadColorPresets();
    _customScenes = [];
    _audioTargets = [];
    notifyListeners();
  }

  @override
  void dispose() {
    _esp32.dispose();
    super.dispose();
  }
}
