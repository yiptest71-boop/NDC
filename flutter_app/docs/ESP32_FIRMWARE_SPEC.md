# NEXUS Dock ESP32 Firmware API Specification (v1.0)

This specification defines the HTTP REST contract consumed by **NDC — Nexus Dock Control**.

## Base URL
- Default SoftAP: `http://192.168.4.1` (port `80`)
- Configurable per saved device (`host` + `port`).

## Endpoints

### 1. `GET /api/status`
Returns controller identity, uptime, active LED state, and detected hardware availability.

```json
{
  "connected": true,
  "device": "NEXUS",
  "firmware": "1.0.0",
  "ip": "192.168.4.1",
  "uptime": 1200,
  "led": {
    "power": true,
    "r": 138,
    "g": 175,
    "b": 200,
    "brightness": 65,
    "effect": "solid",
    "scene": "focus"
  },
  "hardware": {
    "oled": true,
    "encoder": true,
    "touch": true,
    "ledStrip": true
  }
}
```
Missing optional fields (`hardware`, `led.scene`, `uptime`) are safely defaulted by `Esp32Status.tryParse()`.

### 2. `POST /api/led`
```json
{
  "power": true,
  "r": 138,
  "g": 175,
  "b": 200,
  "brightness": 65
}
```

### 3. `POST /api/effect`
Supported `effect` values: `solid`, `breathing`, `colour_cycle`, `chaser`.
```json
{
  "effect": "breathing",
  "speed": 50
}
```

### 4. `POST /api/scene`
Supported `scene` values: `focus`, `relax`, `movie`.
```json
{
  "scene": "focus"
}
```

### 5. `POST /api/hardware/test`
Optional diagnostic endpoint for verifying `oled`, `encoder`, `touch`, or `led`.
```json
{
  "component": "oled"
}
```
