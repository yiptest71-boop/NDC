class HardwarePinSpec {
  final String component;
  final String signal;
  final int gpio;
  final String notes;

  const HardwarePinSpec({
    required this.component,
    required this.signal,
    required this.gpio,
    required this.notes,
  });
}

abstract final class NexusHardwarePins {
  static const String mcuBoard = 'ESP32 DevKit V1';
  static const List<HardwarePinSpec> pinout = [
    HardwarePinSpec(
      component: '0.96" SSD1306 I2C OLED',
      signal: 'OLED SDA',
      gpio: 21,
      notes: 'Default ESP32 I2C data line',
    ),
    HardwarePinSpec(
      component: '0.96" SSD1306 I2C OLED',
      signal: 'OLED SCL',
      gpio: 22,
      notes: 'Default ESP32 I2C clock line',
    ),
    HardwarePinSpec(
      component: 'WS2812B LED Strip',
      signal: 'Data Out',
      gpio: 23,
      notes: '330Ω series resistor recommended',
    ),
    HardwarePinSpec(
      component: 'Rotary Encoder',
      signal: 'CLK',
      gpio: 18,
      notes: 'Quadrature clock input',
    ),
    HardwarePinSpec(
      component: 'Rotary Encoder',
      signal: 'DT',
      gpio: 19,
      notes: 'Quadrature direction input',
    ),
    HardwarePinSpec(
      component: 'Rotary Encoder',
      signal: 'SW',
      gpio: 33,
      notes: 'Push-button switch (internal pull-up)',
    ),
    HardwarePinSpec(
      component: 'Touch Input 1',
      signal: 'TOUCH_1',
      gpio: 25,
      notes: 'Capacitive/digital touch sensor',
    ),
    HardwarePinSpec(
      component: 'Touch Input 2',
      signal: 'TOUCH_2',
      gpio: 26,
      notes: 'Capacitive/digital touch sensor',
    ),
    HardwarePinSpec(
      component: 'Touch Input 3',
      signal: 'TOUCH_3',
      gpio: 27,
      notes: 'Capacitive/digital touch sensor',
    ),
    HardwarePinSpec(
      component: 'Touch Input 4',
      signal: 'TOUCH_4',
      gpio: 32,
      notes: 'Capacitive/digital touch sensor',
    ),
  ];
}
