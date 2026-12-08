import 'package:flutter_test/flutter_test.dart';
import 'package:nexus_dock_control/core/utils/color_utils.dart';
import 'package:nexus_dock_control/core/utils/ip_validator.dart';
import 'package:nexus_dock_control/models/esp32_status.dart';

void main() {
  group('IpValidator', () {
    test('accepts default ESP32 AP IP and hostnames', () {
      expect(IpValidator.validateHost('192.168.4.1'), isNull);
      expect(IpValidator.validateHost('nexus.local'), isNull);
    });

    test('rejects invalid IPs and schemes', () {
      expect(IpValidator.validateHost(''), isNotNull);
      expect(IpValidator.validateHost('http://192.168.4.1'), isNotNull);
      expect(IpValidator.validateHost('999.0.0.1'), isNotNull);
    });

    test('validates ports 1-65535', () {
      expect(IpValidator.validatePort('80'), isNull);
      expect(IpValidator.validatePort('65535'), isNull);
      expect(IpValidator.validatePort('0'), isNotNull);
      expect(IpValidator.validatePort('70000'), isNotNull);
    });
  });

  group('ColorUtils', () {
    test('converts RGB to uppercase HEX and back', () {
      expect(ColorUtils.toHex(138, 175, 200), '#8AAFC8');
      final parsed = ColorUtils.parseHex('#8aafc8');
      expect(parsed, isNotNull);
      expect(parsed!.r, 138);
      expect(parsed.g, 175);
      expect(parsed.b, 200);
    });
  });

  group('Esp32Status', () {
    test('safely parses partial payloads missing hardware or led', () {
      final parsed = Esp32Status.tryParse({
        'connected': true,
        'device': 'NEXUS',
        'firmware': '1.0.0',
      });
      expect(parsed, isNotNull);
      expect(parsed!.device, 'NEXUS');
      expect(parsed.hardware.oled, isNull);
    });

    test('rejects unrelated JSON objects', () {
      expect(Esp32Status.tryParse({'foo': 'bar'}), isNull);
    });
  });
}
