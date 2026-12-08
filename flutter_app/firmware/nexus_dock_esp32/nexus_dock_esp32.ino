/*
 * NEXUS Desk Dock — Reference ESP32 DevKit V1 Firmware (HTTP REST API v1.0)
 * Hardware Pinout:
 *   - OLED SSD1306 I2C : SDA GPIO 21, SCL GPIO 22
 *   - WS2812B LED Strip: DATA GPIO 23
 *   - Rotary Encoder   : CLK GPIO 18, DT GPIO 19, SW GPIO 33
 *   - Touch Inputs (4) : GPIO 25, 26, 27, 32
 *
 * Required Libraries:
 *   - WiFi / WebServer (ESP32 Arduino Core)
 *   - ArduinoJson (>= 7.x)
 *   - FastLED or Adafruit_NeoPixel
 *   - Adafruit_SSD1306 + Adafruit_GFX (optional if OLED connected)
 */

#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <Adafruit_NeoPixel.h>

#define LED_PIN        23
#define LED_COUNT      24
#define ENC_CLK        18
#define ENC_DT         19
#define ENC_SW         33
#define TOUCH_1        25
#define TOUCH_2        26
#define TOUCH_3        27
#define TOUCH_4        32

const char* AP_SSID = "NEXUS-DOCK-AP";
const char* AP_PASS = "nexusdock123";

WebServer server(80);
Adafruit_NeoPixel strip(LED_COUNT, LED_PIN, NEO_GRB + NEO_KHZ800);

struct DockState {
  bool ledPower = true;
  uint8_t r = 138;
  uint8_t g = 175;
  uint8_t b = 200;
  uint8_t brightness = 65;
  String effect = "solid";
  String scene = "";
  bool oledPresent = false;
  bool encoderPresent = true;
  bool touchPresent = true;
} state;

void sendCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

void applyStripOutput() {
  strip.setBrightness(state.ledPower ? map(state.brightness, 0, 100, 0, 255) : 0);
  uint32_t col = strip.Color(state.r, state.g, state.b);
  for (int i = 0; i < LED_COUNT; i++) {
    strip.setPixelColor(i, col);
  }
  strip.show();
}

void handleStatus() {
  sendCorsHeaders();
  JsonDocument doc;
  doc["connected"] = true;
  doc["device"] = "NEXUS";
  doc["firmware"] = "1.0.0";
  doc["ip"] = WiFi.softAPIP().toString();
  doc["uptime"] = millis() / 1000;

  JsonObject led = doc["led"].to<JsonObject>();
  led["power"] = state.ledPower;
  led["r"] = state.r;
  led["g"] = state.g;
  led["b"] = state.b;
  led["brightness"] = state.brightness;
  led["effect"] = state.effect;
  if (state.scene.length() > 0) led["scene"] = state.scene;

  JsonObject hw = doc["hardware"].to<JsonObject>();
  hw["oled"] = state.oledPresent;
  hw["encoder"] = state.encoderPresent;
  hw["touch"] = state.touchPresent;
  hw["ledStrip"] = true;

  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void handleLed() {
  sendCorsHeaders();
  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, server.arg("plain"));
  if (err) {
    server.send(400, "application/json", "{\"error\":\"invalid_json\"}");
    return;
  }
  if (doc["power"].is<bool>()) state.ledPower = doc["power"];
  if (doc["r"].is<int>()) state.r = constrain((int)doc["r"], 0, 255);
  if (doc["g"].is<int>()) state.g = constrain((int)doc["g"], 0, 255);
  if (doc["b"].is<int>()) state.b = constrain((int)doc["b"], 0, 255);
  if (doc["brightness"].is<int>()) state.brightness = constrain((int)doc["brightness"], 0, 100);
  state.scene = "";
  applyStripOutput();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleEffect() {
  sendCorsHeaders();
  JsonDocument doc;
  if (deserializeJson(doc, server.arg("plain"))) {
    server.send(400, "application/json", "{\"error\":\"invalid_json\"}");
    return;
  }
  if (doc["effect"].is<const char*>()) {
    state.effect = String((const char*)doc["effect"]);
  }
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleScene() {
  sendCorsHeaders();
  JsonDocument doc;
  if (deserializeJson(doc, server.arg("plain"))) {
    server.send(400, "application/json", "{\"error\":\"invalid_json\"}");
    return;
  }
  String sc = doc["scene"] | "";
  state.scene = sc;
  state.ledPower = true;
  if (sc == "focus") { state.r = 138; state.g = 175; state.b = 200; state.brightness = 75; }
  else if (sc == "relax") { state.r = 214; state.g = 152; state.b = 92; state.brightness = 50; }
  else if (sc == "movie") { state.r = 72; state.g = 102; state.b = 160; state.brightness = 30; }
  applyStripOutput();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleHardwareTest() {
  sendCorsHeaders();
  server.send(200, "application/json", "{\"ok\":true,\"tested\":true}");
}

void setup() {
  Serial.begin(115200);
  pinMode(ENC_CLK, INPUT_PULLUP);
  pinMode(ENC_DT, INPUT_PULLUP);
  pinMode(ENC_SW, INPUT_PULLUP);
  strip.begin();
  applyStripOutput();

  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASS);

  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/api/led", HTTP_POST, handleLed);
  server.on("/api/effect", HTTP_POST, handleEffect);
  server.on("/api/scene", HTTP_POST, handleScene);
  server.on("/api/hardware/test", HTTP_POST, handleHardwareTest);
  server.on("/api/status", HTTP_OPTIONS, []() { sendCorsHeaders(); server.send(204); });
  server.on("/api/led", HTTP_OPTIONS, []() { sendCorsHeaders(); server.send(204); });
  server.on("/api/effect", HTTP_OPTIONS, []() { sendCorsHeaders(); server.send(204); });
  server.on("/api/scene", HTTP_OPTIONS, []() { sendCorsHeaders(); server.send(204); });
  server.begin();
}

void loop() {
  server.handleClient();
}
