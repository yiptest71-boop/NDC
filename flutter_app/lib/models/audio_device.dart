enum AudioIntegrationType {
  androidLocal('Android Audio Session', [AudioControlCapability.routeStatus]),
  bluetoothProfile('Bluetooth Audio (HFP/A2DP)', [AudioControlCapability.connectionState]),
  windowsCompanion('Windows Companion Service', [
    AudioControlCapability.volume,
    AudioControlCapability.mute,
    AudioControlCapability.outputSwitch,
  ]),
  networkAudio('Network Audio Endpoint (HTTP/WS)', [
    AudioControlCapability.volume,
    AudioControlCapability.mute,
  ]);

  final String label;
  final List<AudioControlCapability> defaultCapabilities;

  const AudioIntegrationType(this.label, this.defaultCapabilities);

  static AudioIntegrationType fromString(String? value) {
    return AudioIntegrationType.values.firstWhere(
      (e) => e.name == value,
      orElse: () => AudioIntegrationType.windowsCompanion,
    );
  }
}

enum AudioControlCapability {
  volume('Master Volume'),
  mute('Mute Toggle'),
  outputSwitch('Output Device Switch'),
  routeStatus('OS Route Inspection'),
  connectionState('Link Status Only');

  final String label;
  const AudioControlCapability(this.label);
}

class AudioTargetDevice {
  final String id;
  final String name;
  final AudioIntegrationType integrationType;
  final String? endpointHost;
  final int? endpointPort;
  final bool isConnected;
  final String lastConnectionState;
  final int volume;
  final bool muted;

  const AudioTargetDevice({
    required this.id,
    required this.name,
    required this.integrationType,
    this.endpointHost,
    this.endpointPort,
    this.isConnected = false,
    this.lastConnectionState = 'Not configured / Disconnected',
    this.volume = 60,
    this.muted = false,
  });

  List<AudioControlCapability> get supportedControls =>
      integrationType.defaultCapabilities;

  AudioTargetDevice copyWith({
    String? name,
    AudioIntegrationType? integrationType,
    String? endpointHost,
    int? endpointPort,
    bool? isConnected,
    String? lastConnectionState,
    int? volume,
    bool? muted,
  }) {
    return AudioTargetDevice(
      id: id,
      name: name ?? this.name,
      integrationType: integrationType ?? this.integrationType,
      endpointHost: endpointHost ?? this.endpointHost,
      endpointPort: endpointPort ?? this.endpointPort,
      isConnected: isConnected ?? this.isConnected,
      lastConnectionState: lastConnectionState ?? this.lastConnectionState,
      volume: volume ?? this.volume,
      muted: muted ?? this.muted,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'integrationType': integrationType.name,
        'endpointHost': endpointHost,
        'endpointPort': endpointPort,
        'lastConnectionState': lastConnectionState,
        'volume': volume,
        'muted': muted,
      };

  factory AudioTargetDevice.fromJson(Map<String, dynamic> json) {
    return AudioTargetDevice(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Audio Target',
      integrationType:
          AudioIntegrationType.fromString(json['integrationType']?.toString()),
      endpointHost: json['endpointHost']?.toString(),
      endpointPort: (json['endpointPort'] as num?)?.toInt(),
      isConnected: false,
      lastConnectionState:
          json['lastConnectionState']?.toString() ?? 'Disconnected',
      volume: (json['volume'] as num?)?.toInt().clamp(0, 100) ?? 60,
      muted: json['muted'] is bool ? json['muted'] as bool : false,
    );
  }
}
