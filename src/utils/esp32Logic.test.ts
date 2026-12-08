import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_CAPABILITIES_BY_TYPE,
  buildDeviceEndpointUrl,
  formatUptime,
  parseEsp32Status,
  parseHexColor,
  rgbToHex,
  validateHost,
  validatePort,
} from './esp32Logic';

test('validateHost accepts valid IPv4 addresses and local hostnames', () => {
  assert.equal(validateHost('192.168.4.1'), null);
  assert.equal(validateHost('10.0.0.42'), null);
  assert.equal(validateHost('nexus.local'), null);
});

test('validateHost rejects invalid hosts, URLs, and empty values', () => {
  assert.ok(validateHost('') !== null);
  assert.ok(validateHost('http://192.168.4.1') !== null);
  assert.ok(validateHost('999.168.4.1') !== null);
  assert.ok(validateHost('192.168.4.1/api') !== null);
});

test('validatePort enforces 1..65535 integer bounds', () => {
  assert.equal(validatePort(80), null);
  assert.equal(validatePort('8080'), null);
  assert.ok(validatePort(0) !== null);
  assert.ok(validatePort(70000) !== null);
  assert.ok(validatePort('abc') !== null);
});

test('rgbToHex and parseHexColor round-trip cleanly', () => {
  assert.equal(rgbToHex(138, 175, 200), '#8AAFC8');
  assert.deepEqual(parseHexColor('#5b8def'), { r: 91, g: 141, b: 239 });
  assert.equal(parseHexColor('#GGGGGG'), null);
  assert.equal(parseHexColor('12345'), null);
});

test('parseEsp32Status parses full payload and safely defaults missing nested fields', () => {
  const full = parseEsp32Status({
    connected: true,
    device: 'NEXUS',
    firmware: '1.0.0',
    ip: '192.168.4.1',
    uptime: 1200,
    led: { power: true, r: 91, g: 141, b: 239, brightness: 80, effect: 'breathing' },
    hardware: { oled: true, encoder: true, touch: false },
  });
  assert.ok(full !== null);
  assert.equal(full.device, 'NEXUS');
  assert.equal(full.led.effect, 'breathing');
  assert.equal(full.hardware.touch, false);
  assert.equal(full.hardware.ledStrip, null);

  const partial = parseEsp32Status({ connected: true, device: 'NEXUS-LITE' });
  assert.ok(partial !== null);
  assert.equal(partial.firmware, 'unknown');
  assert.equal(partial.hardware.oled, null);
  assert.equal(partial.led.brightness, 65);
});

test('parseEsp32Status rejects invalid or unrelated JSON payloads', () => {
  assert.equal(parseEsp32Status(null), null);
  assert.equal(parseEsp32Status([]), null);
  assert.equal(parseEsp32Status({ hello: 'world' }), null);
});

test('buildDeviceEndpointUrl supports both direct ESP32 IP and local virtual endpoint', () => {
  assert.equal(
    buildDeviceEndpointUrl('192.168.4.1', 80, '/status'),
    'http://192.168.4.1/api/status'
  );
  assert.equal(
    buildDeviceEndpointUrl('192.168.1.50', 8080, '/led'),
    'http://192.168.1.50:8080/api/led'
  );
  assert.equal(
    buildDeviceEndpointUrl('127.0.0.1', 3000, '/status', '/api/virtual-esp32'),
    '/api/virtual-esp32/status'
  );
});

test('audio capability filtering strictly separates integration capabilities', () => {
  assert.deepEqual(AUDIO_CAPABILITIES_BY_TYPE.bluetoothProfile, ['connectionState']);
  assert.ok(AUDIO_CAPABILITIES_BY_TYPE.windowsCompanion.includes('volume'));
  assert.equal(AUDIO_CAPABILITIES_BY_TYPE.androidLocal.includes('volume'), false);
});

test('formatUptime formats seconds into h m s', () => {
  assert.equal(formatUptime(3665), '1h 1m 5s');
});
