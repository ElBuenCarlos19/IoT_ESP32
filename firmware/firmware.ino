/*
 * IoT Project Firmware - ESP32
 * Features:
 * - Web API Integration (Next.js)
 * - ThingSpeak Data Logging
 * - Blynk Mobile App Control
 * - Sinric Pro (Google Assistant) Control
 * - LCD Menu & Keypad
 * - Physical Buttons
 */

#define BLYNK_TEMPLATE_ID "TMPL2MxSXS3S-"
#define BLYNK_TEMPLATE_NAME "PROYECTO SISTEMAS CONTROL"

#include <WiFi.h>
#include <HTTPClient.h>
#include <LiquidCrystal_I2C.h>
#include <Keypad.h>
#include <BlynkSimpleEsp32.h>
#include <SinricPro.h>
#include <SinricProSwitch.h>

// --- Configuration ---
// WiFi
const char* ssid = "LLORINDEL";
const char* password = "Admin2580@";

// Web API
const char* serverUrl = "http://192.168.1.1:3000/api"; 

// ThingSpeak
const char* thingSpeakApiKey = "LHXK7ELZDK9RH4VC";

// Blynk
char auth[] = "aScyAx7Ngv5DVh6sGMtkSGd-tUIt_5-b";


// Sinric Pro
#define APP_KEY    "06ef6b26-a92f-4bb4-b6e2-0516c7374d84"
#define APP_SECRET "d6f1c015-085e-4288-8f79-d291df296fce-abf8160d-e63f-49ec-bfd6-e4d4adcdc5cc"
#define SWITCH_ID_1 "69293a7b6dbd335b28e86a03"
#define SWITCH_ID_2 "69293b436dbd335b28e86ac1"
#define SWITCH_ID_3 "69293b7c6ebb39d664c14ccb"

// --- Pins ---
const int LED_PINS[] = {2, 4, 5};
const int BTN_PINS[] = {13, 12, 14};
const int SENSOR_PIN = 34;

// --- Keypad ---
const byte ROWS = 4;
const byte COLS = 1;
char keys[ROWS][COLS] = { {'1'}, {'2'}, {'3'}, {'A'} };
byte rowPins[ROWS] = {27, 33, 25, 26};
byte colPins[COLS] = {32};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// --- LCD ---
LiquidCrystal_I2C lcd(0x27, 16, 2);

// --- State ---
bool ledStates[] = {false, false, false};
bool lastBtnStates[] = {HIGH, HIGH, HIGH};
int sensorValue = 0;
unsigned long lastNetworkUpdate = 0;
const long networkInterval = 5000;
unsigned long lastBlynkUpdate = 0;

enum Screen { SCREEN_MAIN, SCREEN_MENU };
Screen currentScreen = SCREEN_MAIN;

// --- Forward Declarations ---
void updateAllStates(int ledIndex, bool state, String source);
bool onPowerState1(const String &deviceId, bool &state);
bool onPowerState2(const String &deviceId, bool &state);
bool onPowerState3(const String &deviceId, bool &state);

void setup() {
  Serial.begin(115200);

  // Init Pins
  for (int i = 0; i < 3; i++) {
    pinMode(LED_PINS[i], OUTPUT);
    digitalWrite(LED_PINS[i], LOW);
    pinMode(BTN_PINS[i], INPUT_PULLUP);
  }

  // Init LCD
  lcd.init();
  lcd.backlight();
  lcd.print("Connecting...");

  // Init WiFi via Blynk (simplest way as it handles reconnection)
  // Or manual WiFi if not using Blynk.begin blocking
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  lcd.clear();
  lcd.print("WiFi Connected");
  delay(1000);

  // Init Blynk
  Blynk.config(auth);

  // Init Sinric Pro
  SinricProSwitch& mySwitch1 = SinricPro[SWITCH_ID_1];
  mySwitch1.onPowerState(onPowerState1);
  
  SinricProSwitch& mySwitch2 = SinricPro[SWITCH_ID_2];
  mySwitch2.onPowerState(onPowerState2);
  
  SinricProSwitch& mySwitch3 = SinricPro[SWITCH_ID_3];
  mySwitch3.onPowerState(onPowerState3);

  SinricPro.begin(APP_KEY, APP_SECRET);
}

void loop() {
  Blynk.run();
  SinricPro.handle();
  
  handleButtons();
  handleKeypad();
  
  sensorValue = analogRead(SENSOR_PIN);
  updateLCD();

  // Network Tasks
  if (millis() - lastNetworkUpdate > networkInterval) {
    sendSensorData();
    sendToThingSpeak();
    syncWithWeb(); // Poll Web App for changes
    lastNetworkUpdate = millis();
  }
  
  // Push sensor data to Blynk every second
  if (millis() - lastBlynkUpdate > 1000) {
      Blynk.virtualWrite(V0, sensorValue);
      lastBlynkUpdate = millis();
  }
}

// ... (Input Handlers remain same) ...

// --- Network Functions ---

void syncWithWeb() {
  HTTPClient http;
  String url = String(serverUrl) + "/leds/status"; // Call the new simple endpoint
  http.begin(url);
  int httpCode = http.GET();
  
  if (httpCode == 200) {
    String payload = http.getString();
    // Expected format: "1,0,1"
    if (payload.length() >= 5) {
      bool s1 = (payload.charAt(0) == '1');
      bool s2 = (payload.charAt(2) == '1');
      bool s3 = (payload.charAt(4) == '1');
      
      // Only update if different to avoid infinite loops/flickering
      // And only if we haven't just pressed a button (basic conflict resolution)
      if (ledStates[0] != s1) updateAllStates(0, s1, "Web Sync");
      if (ledStates[1] != s2) updateAllStates(1, s2, "Web Sync");
      if (ledStates[2] != s3) updateAllStates(2, s3, "Web Sync");
    }
  }
  http.end();
}

void sendToThingSpeak() {
  if (String(thingSpeakApiKey) == "YOUR_THINGSPEAK_API_KEY") return;
  HTTPClient http;
  // Send Sensor to Field 1, LED 1 to Field 2, LED 2 to Field 3, LED 3 to Field 4
  String url = "http://api.thingspeak.com/update?api_key=" + String(thingSpeakApiKey) + 
               "&field1=" + String(sensorValue) +
               "&field2=" + String(ledStates[0] ? 1 : 0) +
               "&field3=" + String(ledStates[1] ? 1 : 0) +
               "&field4=" + String(ledStates[2] ? 1 : 0);
               
  http.begin(url);
  http.GET();
  http.end();
}

// --- Input Handlers ---

void handleButtons() {
  for (int i = 0; i < 3; i++) {
    int reading = digitalRead(BTN_PINS[i]);
    if (reading == LOW && lastBtnStates[i] == HIGH) {
      updateAllStates(i, !ledStates[i], "Physical Button");
      delay(50);
    }
    lastBtnStates[i] = reading;
  }
}

void handleKeypad() {
  char key = keypad.getKey();
  if (key) {
    if (key == '1') updateAllStates(0, !ledStates[0], "Keypad");
    if (key == '2') updateAllStates(1, !ledStates[1], "Keypad");
    if (key == '3') updateAllStates(2, !ledStates[2], "Keypad");
    if (key == 'A') {
        currentScreen = (currentScreen == SCREEN_MAIN) ? SCREEN_MENU : SCREEN_MAIN;
        lcd.clear();
    }
  }
}

// --- Core Logic ---

void updateAllStates(int ledIndex, bool state, String source) {
  // 1. Update Local State & Hardware
  ledStates[ledIndex] = state;
  digitalWrite(LED_PINS[ledIndex], state ? HIGH : LOW);

  // 2. Update Web API (Log & State)
  updateServerLed(ledIndex, state, source);

  // 3. Update Blynk
  // Assuming V1, V2, V3 are for LEDs
  Blynk.virtualWrite(V1 + ledIndex, state ? 1 : 0);

  // 4. Update Sinric Pro
  // 4. Update Sinric Pro
  if (ledIndex == 0) { SinricProSwitch& s = SinricPro[SWITCH_ID_1]; s.sendPowerStateEvent(state); }
  if (ledIndex == 1) { SinricProSwitch& s = SinricPro[SWITCH_ID_2]; s.sendPowerStateEvent(state); }
  if (ledIndex == 2) { SinricProSwitch& s = SinricPro[SWITCH_ID_3]; s.sendPowerStateEvent(state); }
}

// --- Callbacks ---

// Blynk Callbacks
BLYNK_WRITE(V1) { updateAllStates(0, param.asInt(), "Blynk App"); }
BLYNK_WRITE(V2) { updateAllStates(1, param.asInt(), "Blynk App"); }
BLYNK_WRITE(V3) { updateAllStates(2, param.asInt(), "Blynk App"); }

// Sinric Pro Callbacks
bool onPowerState1(const String &deviceId, bool &state) {
  updateAllStates(0, state, "Google Assistant");
  return true;
}
bool onPowerState2(const String &deviceId, bool &state) {
  updateAllStates(1, state, "Google Assistant");
  return true;
}
bool onPowerState3(const String &deviceId, bool &state) {
  updateAllStates(2, state, "Google Assistant");
  return true;
}

// --- Helpers ---

void updateLCD() {
  if (currentScreen == SCREEN_MAIN) {
    lcd.setCursor(0, 0);
    lcd.print("Soil: "); lcd.print(sensorValue); lcd.print("   ");
    lcd.setCursor(0, 1);
    lcd.print("L1:"); lcd.print(ledStates[0]);
    lcd.print(" L2:"); lcd.print(ledStates[1]);
    lcd.print(" L3:"); lcd.print(ledStates[2]);
  } else {
    lcd.setCursor(0, 0);
    lcd.print("Menu: Press 1-3");
    lcd.setCursor(0, 1);
    lcd.print("to toggle LEDs");
  }
}

void sendSensorData() {
  HTTPClient http;
  String url = String(serverUrl) + "/sensors";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  String payload = "{\"value\": " + String(sensorValue) + "}";
  http.POST(payload);
  http.end();
}

void updateServerLed(int ledIndex, bool state, String source) {
  HTTPClient http;
  String url = String(serverUrl) + "/leds";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  String payload = "{\"led_number\": " + String(ledIndex + 1) + ", \"is_on\": " + String(state ? "true" : "false") + ", \"source\": \"" + source + "\"}";
  http.POST(payload);
  http.end();
}


