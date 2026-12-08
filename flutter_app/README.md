# NDC — Nexus Dock Control (Flutter Android Application)

Universal hardware control center for the ESP32-based **NEXUS** desk dock and independent desk devices.

## Project Structure

```
flutter_app/
├── android/
│   ├── app/build.gradle                 # Package: com.nexus.dockcontrol, minSdk 23, targetSdk 35
│   └── app/src/main/
│       ├── AndroidManifest.xml          # Minimal network permissions + cleartext config
│       └── res/xml/network_security_config.xml
├── lib/
│   ├── main.dart
│   ├── app/app.dart
│   ├── theme/                           # Material 3 dark-first & light-ready design system
│   ├── navigation/ndc_shell.dart        # Adaptive NavigationBar / NavigationRail
│   ├── core/                            # API constants, ESP32 GPIO pinout, validators
│   ├── models/                          # Device, ESP32 status, Lighting, Audio, Settings
│   ├── services/                        # Esp32Service, DeviceManager, StorageService
│   ├── features/                        # Dashboard, Lighting, Audio, Devices, Dock, Settings
│   └── widgets/                         # Reusable industrial cards, dialogs, status indicators
├── firmware/nexus_dock_esp32/           # Reference ESP32 DevKit V1 Arduino sketch
└── docs/ESP32_FIRMWARE_SPEC.md          # Complete REST contract
```

## Hardware Pin Configuration (ESP32 DevKit V1)

| Subsystem | Signal | GPIO |
| :--- | :--- | :--- |
| 0.96" SSD1306 I2C OLED | SDA | 21 |
| 0.96" SSD1306 I2C OLED | SCL | 22 |
| WS2812B LED Strip | DATA | 23 |
| Rotary Encoder | CLK | 18 |
| Rotary Encoder | DT | 19 |
| Rotary Encoder | SW | 33 |
| Capacitive Touch Inputs | TOUCH 1–4 | 25, 26, 27, 32 |

## Build Instructions (Android APK)

1. Ensure Flutter SDK (>= 3.22 / Dart >= 3.4) and Android SDK (API 35) are installed.
2. Navigate to `flutter_app/`:
   ```bash
   cd flutter_app
   flutter pub get
   flutter analyze
   flutter test
   flutter build apk --release
   ```
3. The release APK is generated at:
   `build/app/outputs/flutter-apk/app-release.apk`

## Replacing the Launcher Icon

Adaptive vector placeholders are located at:
- `android/app/src/main/res/drawable/ic_launcher_foreground.xml`
- `android/app/src/main/res/drawable/ic_launcher_background.xml`

To replace with custom PNG assets, generate mipmap PNGs (`mdpi` through `xxxhdpi`) or add `flutter_launcher_icons` to `dev_dependencies` and run `dart run flutter_launcher_icons`.

## Connecting to Your ESP32

1. Flash `firmware/nexus_dock_esp32/nexus_dock_esp32.ino` to your ESP32 DevKit V1 (or implement the endpoints in `docs/ESP32_FIRMWARE_SPEC.md`).
2. On your Android phone, join the ESP32 Wi-Fi Access Point (`NEXUS-DOCK-AP` by default) or ensure both devices are on the same LAN.
3. Open **NDC → Devices → Add Device**, enter `192.168.4.1` (port `80`), tap **Test Connection**, and save.
4. Note on Android Cleartext Traffic: `network_security_config.xml` allows HTTP to `192.168.4.1`, `nexus.local`, `esp32.local`, and `AndroidManifest.xml` enables local cleartext so custom LAN IPv4 addresses work out of the box.
