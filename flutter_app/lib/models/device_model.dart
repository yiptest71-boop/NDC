enum DeviceCategory {
  esp32('ESP32 Dock'),
  ledController('LED Controller'),
  audioDevice('Audio Device'),
  networkDevice('Network Device'),
  customIntegration('Custom Integration');

  final String label;
  const DeviceCategory(this.label);

  static DeviceCategory fromString(String? value) {
    return DeviceCategory.values.firstWhere(
      (e) => e.name == value,
      orElse: () => DeviceCategory.esp32,
    );
  }
}

enum ConnectionStatus {
  connected('Connected'),
  connecting('Connecting'),
  disconnected('Disconnected'),
  connectionFailed('Connection failed'),
  unsupportedFirmware('Unsupported firmware'),
  deviceUnavailable('Device unavailable');

  final String label;
  const ConnectionStatus(this.label);

  bool get isConnected => this == ConnectionStatus.connected;
  bool get isBusy => this == ConnectionStatus.connecting;
  bool get hasError =>
      this == ConnectionStatus.connectionFailed ||
      this == ConnectionStatus.unsupportedFirmware ||
      this == ConnectionStatus.deviceUnavailable;
}

class ManagedDevice {
  final String id;
  final String name;
  final DeviceCategory category;
  final String host;
  final int port;
  final String? firmwareVersion;
  final DateTime? lastSeenAt;
  final Map<String, dynamic> metadata;

  const ManagedDevice({
    required this.id,
    required this.name,
    required this.category,
    required this.host,
    this.port = 80,
    this.firmwareVersion,
    this.lastSeenAt,
    this.metadata = const {},
  });

  ManagedDevice copyWith({
    String? id,
    String? name,
    DeviceCategory? category,
    String? host,
    int? port,
    String? firmwareVersion,
    DateTime? lastSeenAt,
    Map<String, dynamic>? metadata,
  }) {
    return ManagedDevice(
      id: id ?? this.id,
      name: name ?? this.name,
      category: category ?? this.category,
      host: host ?? this.host,
      port: port ?? this.port,
      firmwareVersion: firmwareVersion ?? this.firmwareVersion,
      lastSeenAt: lastSeenAt ?? this.lastSeenAt,
      metadata: metadata ?? this.metadata,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'category': category.name,
        'host': host,
        'port': port,
        'firmwareVersion': firmwareVersion,
        'lastSeenAt': lastSeenAt?.toIso8601String(),
        'metadata': metadata,
      };

  factory ManagedDevice.fromJson(Map<String, dynamic> json) {
    return ManagedDevice(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Unnamed Device',
      category: DeviceCategory.fromString(json['category']?.toString()),
      host: json['host']?.toString() ?? '192.168.4.1',
      port: (json['port'] is num) ? (json['port'] as num).toInt() : 80,
      firmwareVersion: json['firmwareVersion']?.toString(),
      lastSeenAt: json['lastSeenAt'] != null
          ? DateTime.tryParse(json['lastSeenAt'].toString())
          : null,
      metadata: (json['metadata'] is Map<String, dynamic>)
          ? json['metadata'] as Map<String, dynamic>
          : const {},
    );
  }
}
