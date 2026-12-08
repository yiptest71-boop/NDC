class Esp32LedTelemetry {
  final bool power;
  final int r;
  final int g;
  final int b;
  final int brightness;
  final String effect;
  final String? scene;

  const Esp32LedTelemetry({
    required this.power,
    required this.r,
    required this.g,
    required this.b,
    required this.brightness,
    required this.effect,
    this.scene,
  });

  factory Esp32LedTelemetry.fromJson(Map<String, dynamic>? json) {
    if (json == null) {
      return const Esp32LedTelemetry(
        power: false,
        r: 138,
        g: 175,
        b: 200,
        brightness: 50,
        effect: 'solid',
      );
    }
    return Esp32LedTelemetry(
      power: json['power'] is bool ? json['power'] as bool : false,
      r: _clampInt(json['r'], 0, 255, 138),
      g: _clampInt(json['g'], 0, 255, 175),
      b: _clampInt(json['b'], 0, 255, 200),
      brightness: _clampInt(json['brightness'], 0, 100, 65),
      effect: json['effect']?.toString() ?? 'solid',
      scene: json['scene']?.toString(),
    );
  }

  static int _clampInt(dynamic v, int min, int max, int fallback) {
    if (v is num) {
      return v.toInt().clamp(min, max);
    }
    return fallback;
  }
}

class Esp32HardwareAvailability {
  final bool? oled;
  final bool? encoder;
  final bool? touch;
  final bool? ledStrip;

  const Esp32HardwareAvailability({
    this.oled,
    this.encoder,
    this.touch,
    this.ledStrip,
  });

  factory Esp32HardwareAvailability.fromJson(Map<String, dynamic>? json) {
    if (json == null) {
      return const Esp32HardwareAvailability();
    }
    return Esp32HardwareAvailability(
      oled: json['oled'] is bool ? json['oled'] as bool : null,
      encoder: json['encoder'] is bool ? json['encoder'] as bool : null,
      touch: json['touch'] is bool ? json['touch'] as bool : null,
      ledStrip: json['ledStrip'] is bool ? json['ledStrip'] as bool : null,
    );
  }
}

class Esp32Status {
  final bool connected;
  final String device;
  final String firmware;
  final String ip;
  final int uptimeSeconds;
  final Esp32LedTelemetry led;
  final Esp32HardwareAvailability hardware;

  const Esp32Status({
    required this.connected,
    required this.device,
    required this.firmware,
    required this.ip,
    required this.uptimeSeconds,
    required this.led,
    required this.hardware,
  });

  /// Safe parser that validates required root schema and handles missing optional fields.
  static Esp32Status? tryParse(Map<String, dynamic> json) {
    if (!json.containsKey('device') && !json.containsKey('connected')) {
      return null;
    }
    final ledRaw = json['led'];
    final hwRaw = json['hardware'];
    return Esp32Status(
      connected: json['connected'] is bool ? json['connected'] as bool : true,
      device: json['device']?.toString() ?? 'NEXUS',
      firmware: json['firmware']?.toString() ?? 'unknown',
      ip: json['ip']?.toString() ?? '192.168.4.1',
      uptimeSeconds: (json['uptime'] is num) ? (json['uptime'] as num).toInt() : 0,
      led: Esp32LedTelemetry.fromJson(
        ledRaw is Map<String, dynamic> ? ledRaw : null,
      ),
      hardware: Esp32HardwareAvailability.fromJson(
        hwRaw is Map<String, dynamic> ? hwRaw : null,
      ),
    );
  }
}
