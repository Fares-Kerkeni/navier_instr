# README - Intégration MQTT avec Appareils Réels

## Vue d'Ensemble

Ce document explique comment connecter des appareils IoT physiques (ESP32, Arduino, Raspberry Pi, etc.) au système de gestion de configurations via MQTT. Il couvre l'implémentation côté firmware, les topics, les payloads, et les bonnes pratiques.

---

## Table des Matières

1. [Architecture MQTT](#architecture-mqtt)
2. [Configuration Réseau](#configuration-réseau)
3. [Authentification](#authentification)
4. [Topics et Payloads](#topics-et-payloads)
5. [Implémentation Firmware](#implémentation-firmware)
6. [Exemples de Code](#exemples-de-code)
7. [Workflow de Déploiement](#workflow-de-déploiement)
8. [Gestion d'Erreurs](#gestion-derreurs)
9. [Sécurité en Production](#sécurité-en-production)
10. [Debugging](#debugging)

---

## Architecture MQTT

### Composants

```
┌──────────────┐         ┌──────────────┐         ┌─────────────┐
│   Appareil   │◀───────▶│ MQTT Broker  │◀───────▶│   Next.js   │
│     IoT      │  MQTT   │   (Aedes)    │   API   │   Backend   │
│  (Firmware)  │ Port    │ Port 1883    │         │             │
└──────────────┘  1883   └──────────────┘         └─────────────┘
                                │
                                ▼
                         ┌─────────────┐
                         │  Supabase   │
                         │  Database   │
                         └─────────────┘
```

### Flux de Données

1. **Connexion Initiale** :
   - Appareil → Broker MQTT (port 1883)
   - Authentification par serial number
   - Broker → Database (mise à jour `last_seen`)

2. **Télémétrie** :
   - Appareil → Topic `v1/devices/{serial}/telemetry`
   - Broker → Database (stockage optionnel)

3. **Configuration** :
   - Admin UI → API Deploy
   - API → Broker → Topic `v1/devices/{serial}/config`
   - Appareil reçoit payload avec URL signed

4. **Téléchargement Firmware** :
   - Appareil → HTTPS vers Supabase Storage
   - Download fichier .bin via signed URL

5. **Réponse** :
   - Appareil → Topic `v1/devices/{serial}/config/response`
   - Broker → Database (mise à jour statut déploiement)

---

## Configuration Réseau

### Broker MQTT

**URL de Production** :
```
mqtt://votre-serveur.com:1883
```

**URL de Développement** :
```
mqtt://localhost:1883
```

### Paramètres de Connexion

| Paramètre | Valeur Recommandée | Description |
|-----------|-------------------|-------------|
| Protocol | MQTT v3.1.1 | Version du protocole |
| Port | 1883 (TCP) ou 8883 (TLS) | Port standard MQTT |
| Keep-Alive | 60 secondes | Heartbeat |
| Clean Session | true | Nouvelle session à chaque connexion |
| QoS | 0 (telemetry), 1 (config) | Quality of Service |
| Client ID | `device-{serial}` | Identifiant unique |

### Connexion WiFi (ESP32)

```cpp
#include <WiFi.h>

const char* WIFI_SSID = "VotreSSID";
const char* WIFI_PASSWORD = "VotreMotDePasse";

void connectWiFi() {
  Serial.print("Connexion WiFi...");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println(" Connecté!");
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
}
```

---

## Authentification

### Développement (Simple)

**Username** : Serial number de l'appareil
**Password** : (optionnel)

```cpp
// ESP32 Example
const char* DEVICE_SERIAL = "ESP32-001";
client.setUsernamePassword(DEVICE_SERIAL, "");
```

### Production (Recommandé)

**Username** : Serial number
**Password** : JWT token signé

#### Génération du Token (Backend)

```typescript
// API endpoint pour générer token device
import jwt from 'jsonwebtoken'

export async function POST(request: Request) {
  const { serial_number } = await request.json()

  const token = jwt.sign(
    {
      serial: serial_number,
      type: 'device',
      iat: Math.floor(Date.now() / 1000)
    },
    process.env.MQTT_JWT_SECRET!,
    { expiresIn: '30d' }
  )

  return Response.json({ token })
}
```

#### Utilisation du Token (Firmware)

```cpp
// Hardcoded dans firmware ou récupéré lors de la fabrication
const char* DEVICE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";

client.setUsernamePassword(DEVICE_SERIAL, DEVICE_TOKEN);
```

#### Vérification Broker (broker.js)

```javascript
broker.authenticate = async (client, username, password, callback) => {
  const serial = username.toString()
  const token = password.toString()

  try {
    // Vérifier JWT
    const decoded = jwt.verify(token, process.env.MQTT_JWT_SECRET)

    if (decoded.serial !== serial) {
      return callback(null, false)
    }

    // Vérifier que l'appareil existe en BDD
    const { data } = await supabase
      .from('devices')
      .select('id')
      .eq('serial_number', serial)
      .single()

    callback(null, !!data)
  } catch (error) {
    callback(null, false)
  }
}
```

---

## Topics et Payloads

### 1. Topic de Connexion

**Topic** : `v1/devices/{serial_number}/connect`
**Direction** : Device → Broker
**QoS** : 0
**Retain** : false

**Payload** :
```json
{
  "serial_number": "ESP32-001",
  "firmware_version": "1.0.0",
  "hardware_version": "v2",
  "capabilities": ["temp", "humidity", "pressure"],
  "ip_address": "192.168.1.42"
}
```

**Exemple Envoi (ESP32)** :
```cpp
void publishConnect() {
  StaticJsonDocument<256> doc;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["firmware_version"] = FIRMWARE_VERSION;
  doc["hardware_version"] = "v2";

  JsonArray capabilities = doc.createNestedArray("capabilities");
  capabilities.add("temp");
  capabilities.add("humidity");

  doc["ip_address"] = WiFi.localIP().toString();

  String payload;
  serializeJson(doc, payload);

  String topic = "v1/devices/" + String(DEVICE_SERIAL) + "/connect";
  client.publish(topic.c_str(), payload.c_str(), false, 0);
}
```

### 2. Topic de Télémétrie

**Topic** : `v1/devices/{serial_number}/telemetry`
**Direction** : Device → Broker
**QoS** : 0
**Retain** : false
**Fréquence** : Toutes les 10-60 secondes

**Payload** :
```json
{
  "temperature": 23.5,
  "humidity": 65.2,
  "pressure": 1013.25,
  "battery_level": 87,
  "rssi": -65,
  "uptime": 3600,
  "timestamp": "2025-01-15T10:30:00Z"
}
```

**Exemple Envoi (ESP32)** :
```cpp
void publishTelemetry() {
  StaticJsonDocument<256> doc;
  doc["temperature"] = readTemperature();
  doc["humidity"] = readHumidity();
  doc["battery_level"] = readBatteryLevel();
  doc["rssi"] = WiFi.RSSI();
  doc["uptime"] = millis() / 1000;
  doc["timestamp"] = getCurrentTimestamp();

  String payload;
  serializeJson(doc, payload);

  String topic = "v1/devices/" + String(DEVICE_SERIAL) + "/telemetry";
  client.publish(topic.c_str(), payload.c_str(), false, 0);

  Serial.println("📡 Telemetry sent");
}
```

### 3. Topic de Configuration (Réception)

**Topic** : `v1/devices/{serial_number}/config`
**Direction** : Broker → Device
**QoS** : 1
**Retain** : false

**Payload Reçu** :
```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "config_version_id": "660e8400-e29b-41d4-a716-446655440000",
  "version": "1.2.3",
  "file_url": "https://xxx.supabase.co/storage/v1/object/sign/device-configs/...",
  "file_hash": "a3f5b9c2d1e4f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1",
  "file_size": 524288,
  "metadata": {
    "description": "Firmware update v1.2.3",
    "changelog": "Bug fixes and improvements"
  }
}
```

**Exemple Réception (ESP32)** :
```cpp
void onMessageReceived(String &topic, String &payload) {
  Serial.println("📩 Message reçu sur: " + topic);

  StaticJsonDocument<1024> doc;
  DeserializationError error = deserializeJson(doc, payload);

  if (error) {
    Serial.println("❌ Erreur parsing JSON");
    return;
  }

  if (topic.endsWith("/config")) {
    handleConfigMessage(doc);
  }
}

void handleConfigMessage(JsonDocument &doc) {
  String deployment_id = doc["deployment_id"];
  String version = doc["version"];
  String file_url = doc["file_url"];
  String file_hash = doc["file_hash"];
  int file_size = doc["file_size"];

  Serial.println("📦 Configuration reçue:");
  Serial.println("   Version: " + version);
  Serial.println("   Taille: " + String(file_size) + " bytes");

  // Télécharger et appliquer
  downloadAndApplyConfig(deployment_id, file_url, file_hash, file_size);
}
```

### 4. Topic de Réponse (Envoi)

**Topic** : `v1/devices/{serial_number}/config/response`
**Direction** : Device → Broker
**QoS** : 1
**Retain** : false

**Payload Success** :
```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "applied",
  "applied_at": "2025-01-15T10:35:00Z",
  "details": {
    "download_time_ms": 2340,
    "apply_time_ms": 1200,
    "previous_version": "1.2.2",
    "new_version": "1.2.3"
  }
}
```

**Payload Error** :
```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "failed",
  "error": "Hash mismatch after download",
  "details": {
    "expected_hash": "a3f5b9c2...",
    "received_hash": "b4g6c0d3...",
    "download_time_ms": 2340
  }
}
```

**Exemple Envoi (ESP32)** :
```cpp
void sendConfigResponse(String deployment_id, String status, String error = "") {
  StaticJsonDocument<512> doc;
  doc["deployment_id"] = deployment_id;
  doc["status"] = status; // "acknowledged", "applied", "failed"

  if (error != "") {
    doc["error"] = error;
  }

  if (status == "applied") {
    doc["applied_at"] = getCurrentTimestamp();

    JsonObject details = doc.createNestedObject("details");
    details["download_time_ms"] = downloadTimeMs;
    details["apply_time_ms"] = applyTimeMs;
    details["previous_version"] = PREVIOUS_VERSION;
    details["new_version"] = CURRENT_VERSION;
  }

  String payload;
  serializeJson(doc, payload);

  String topic = "v1/devices/" + String(DEVICE_SERIAL) + "/config/response";
  client.publish(topic.c_str(), payload.c_str(), false, 1);

  Serial.println("📤 Réponse envoyée: " + status);
}
```

---

## Implémentation Firmware

### Bibliothèques Requises

#### ESP32 / Arduino
```cpp
#include <WiFi.h>              // Connexion WiFi
#include <PubSubClient.h>      // Client MQTT (ou MQTTClient)
#include <HTTPClient.h>        // Téléchargement fichiers
#include <Update.h>            // OTA Update
#include <ArduinoJson.h>       // Parsing JSON
#include <mbedtls/sha256.h>    // Vérification hash
```

#### Python (Raspberry Pi)
```python
import paho.mqtt.client as mqtt
import requests
import hashlib
import json
import time
```

### Workflow Complet (ESP32)

```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <HTTPClient.h>
#include <Update.h>
#include <ArduinoJson.h>
#include <mbedtls/sha256.h>

// Configuration
const char* WIFI_SSID = "VotreSSID";
const char* WIFI_PASSWORD = "VotrePassword";
const char* MQTT_BROKER = "votre-serveur.com";
const int MQTT_PORT = 1883;
const char* DEVICE_SERIAL = "ESP32-001";
const char* FIRMWARE_VERSION = "1.0.0";

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

void setup() {
  Serial.begin(115200);

  // Connexion WiFi
  connectWiFi();

  // Configuration MQTT
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(onMessageReceived);
  mqttClient.setBufferSize(2048); // Important pour gros payloads

  // Connexion MQTT
  connectMQTT();

  // Annoncer connexion
  publishConnect();
}

void loop() {
  // Maintenir connexion MQTT
  if (!mqttClient.connected()) {
    connectMQTT();
  }
  mqttClient.loop();

  // Envoyer télémétrie toutes les 30s
  static unsigned long lastTelemetry = 0;
  if (millis() - lastTelemetry > 30000) {
    publishTelemetry();
    lastTelemetry = millis();
  }
}

void connectWiFi() {
  Serial.print("Connexion WiFi...");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println(" OK");
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
}

void connectMQTT() {
  while (!mqttClient.connected()) {
    Serial.print("Connexion MQTT...");

    String clientId = "device-" + String(DEVICE_SERIAL);

    if (mqttClient.connect(clientId.c_str(), DEVICE_SERIAL, "")) {
      Serial.println(" OK");

      // S'abonner au topic de configuration
      String configTopic = "v1/devices/" + String(DEVICE_SERIAL) + "/config";
      mqttClient.subscribe(configTopic.c_str(), 1);

      Serial.println("Abonné à: " + configTopic);
    } else {
      Serial.print(" Échec, rc=");
      Serial.println(mqttClient.state());
      delay(5000);
    }
  }
}

void onMessageReceived(char* topic, byte* payload, unsigned int length) {
  Serial.println("\n📩 Message reçu sur: " + String(topic));

  // Convertir payload en String
  String payloadStr = "";
  for (unsigned int i = 0; i < length; i++) {
    payloadStr += (char)payload[i];
  }

  // Parser JSON
  StaticJsonDocument<2048> doc;
  DeserializationError error = deserializeJson(doc, payloadStr);

  if (error) {
    Serial.println("❌ Erreur parsing JSON: " + String(error.c_str()));
    return;
  }

  // Vérifier le topic
  String topicStr = String(topic);
  if (topicStr.endsWith("/config")) {
    handleConfigUpdate(doc);
  }
}

void handleConfigUpdate(JsonDocument &doc) {
  String deployment_id = doc["deployment_id"];
  String version = doc["version"];
  String file_url = doc["file_url"];
  String file_hash = doc["file_hash"];
  int file_size = doc["file_size"];

  Serial.println("📦 Configuration Update:");
  Serial.println("   Deployment ID: " + deployment_id);
  Serial.println("   Version: " + version);
  Serial.println("   Taille: " + String(file_size) + " bytes");

  // Envoyer "acknowledged"
  sendConfigResponse(deployment_id, "acknowledged");

  // Télécharger et appliquer
  bool success = downloadAndApplyFirmware(file_url, file_hash, file_size);

  if (success) {
    sendConfigResponse(deployment_id, "applied");
    Serial.println("✅ Firmware appliqué, redémarrage...");
    delay(1000);
    ESP.restart();
  } else {
    sendConfigResponse(deployment_id, "failed", "Download or verification failed");
  }
}

bool downloadAndApplyFirmware(String url, String expectedHash, int expectedSize) {
  HTTPClient http;

  Serial.println("🔄 Téléchargement firmware...");
  http.begin(url);

  int httpCode = http.GET();

  if (httpCode != HTTP_CODE_OK) {
    Serial.println("❌ Erreur HTTP: " + String(httpCode));
    http.end();
    return false;
  }

  int contentLength = http.getSize();
  if (contentLength != expectedSize) {
    Serial.println("❌ Taille incorrecte: " + String(contentLength) + " vs " + String(expectedSize));
    http.end();
    return false;
  }

  // Initialiser OTA Update
  if (!Update.begin(contentLength)) {
    Serial.println("❌ Erreur Update.begin()");
    http.end();
    return false;
  }

  // Stream download avec vérification hash
  WiFiClient *stream = http.getStreamPtr();
  mbedtls_sha256_context sha256_ctx;
  mbedtls_sha256_init(&sha256_ctx);
  mbedtls_sha256_starts(&sha256_ctx, 0);

  uint8_t buff[128];
  int written = 0;

  while (http.connected() && (written < contentLength)) {
    size_t available = stream->available();

    if (available) {
      int bytesRead = stream->readBytes(buff, min(available, sizeof(buff)));

      // Écrire dans flash
      Update.write(buff, bytesRead);

      // Update hash
      mbedtls_sha256_update(&sha256_ctx, buff, bytesRead);

      written += bytesRead;

      // Afficher progression
      if (written % 10240 == 0) {
        Serial.print(".");
      }
    }
    delay(1);
  }

  Serial.println("");

  // Finaliser hash
  uint8_t hash[32];
  mbedtls_sha256_finish(&sha256_ctx, hash);
  mbedtls_sha256_free(&sha256_ctx);

  // Convertir hash en string
  String hashStr = "";
  for (int i = 0; i < 32; i++) {
    char hex[3];
    sprintf(hex, "%02x", hash[i]);
    hashStr += hex;
  }

  Serial.println("Hash calculé: " + hashStr);
  Serial.println("Hash attendu: " + expectedHash);

  // Vérifier hash
  if (hashStr != expectedHash) {
    Serial.println("❌ Hash mismatch!");
    Update.abort();
    http.end();
    return false;
  }

  // Finaliser update
  if (Update.end(true)) {
    Serial.println("✅ Firmware téléchargé et vérifié");
    http.end();
    return true;
  } else {
    Serial.println("❌ Erreur Update.end()");
    http.end();
    return false;
  }
}

void sendConfigResponse(String deployment_id, String status, String error = "") {
  StaticJsonDocument<512> doc;
  doc["deployment_id"] = deployment_id;
  doc["status"] = status;

  if (error != "") {
    doc["error"] = error;
  }

  String payload;
  serializeJson(doc, payload);

  String topic = "v1/devices/" + String(DEVICE_SERIAL) + "/config/response";
  mqttClient.publish(topic.c_str(), payload.c_str(), true); // QoS 1

  Serial.println("📤 Réponse: " + status);
}

void publishConnect() {
  StaticJsonDocument<256> doc;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["firmware_version"] = FIRMWARE_VERSION;
  doc["ip_address"] = WiFi.localIP().toString();

  String payload;
  serializeJson(doc, payload);

  String topic = "v1/devices/" + String(DEVICE_SERIAL) + "/connect";
  mqttClient.publish(topic.c_str(), payload.c_str());
}

void publishTelemetry() {
  StaticJsonDocument<256> doc;
  doc["temperature"] = 25.3; // Remplacer par vraie lecture
  doc["humidity"] = 60.2;
  doc["rssi"] = WiFi.RSSI();
  doc["uptime"] = millis() / 1000;

  String payload;
  serializeJson(doc, payload);

  String topic = "v1/devices/" + String(DEVICE_SERIAL) + "/telemetry";
  mqttClient.publish(topic.c_str(), payload.c_str());

  Serial.println("📡 Telemetry sent");
}
```

---

## Exemples de Code

### Python (Raspberry Pi)

```python
import paho.mqtt.client as mqtt
import requests
import hashlib
import json
import time
from datetime import datetime

# Configuration
MQTT_BROKER = "votre-serveur.com"
MQTT_PORT = 1883
DEVICE_SERIAL = "RPI-001"
FIRMWARE_VERSION = "1.0.0"

# Callback connexion
def on_connect(client, userdata, flags, rc):
    print(f"✅ Connecté au broker MQTT (rc={rc})")

    # S'abonner au topic config
    config_topic = f"v1/devices/{DEVICE_SERIAL}/config"
    client.subscribe(config_topic, qos=1)
    print(f"📥 Abonné à: {config_topic}")

    # Annoncer connexion
    publish_connect(client)

# Callback message
def on_message(client, userdata, msg):
    print(f"\n📩 Message reçu sur: {msg.topic}")

    try:
        payload = json.loads(msg.payload.decode())

        if msg.topic.endswith("/config"):
            handle_config_update(client, payload)
    except Exception as e:
        print(f"❌ Erreur: {e}")

def handle_config_update(client, payload):
    deployment_id = payload["deployment_id"]
    version = payload["version"]
    file_url = payload["file_url"]
    file_hash = payload["file_hash"]
    file_size = payload["file_size"]

    print(f"📦 Configuration Update:")
    print(f"   Version: {version}")
    print(f"   Taille: {file_size} bytes")

    # Envoyer "acknowledged"
    send_config_response(client, deployment_id, "acknowledged")

    # Télécharger fichier
    success = download_and_verify(file_url, file_hash, "/tmp/firmware.bin")

    if success:
        # Appliquer (ici juste simulé)
        print("✅ Configuration appliquée")
        send_config_response(client, deployment_id, "applied")
    else:
        send_config_response(client, deployment_id, "failed", "Download failed")

def download_and_verify(url, expected_hash, output_path):
    print("🔄 Téléchargement...")

    try:
        response = requests.get(url, stream=True)
        response.raise_for_status()

        sha256_hash = hashlib.sha256()

        with open(output_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
                sha256_hash.update(chunk)

        calculated_hash = sha256_hash.hexdigest()

        print(f"Hash calculé: {calculated_hash}")
        print(f"Hash attendu: {expected_hash}")

        if calculated_hash == expected_hash:
            print("✅ Hash vérifié")
            return True
        else:
            print("❌ Hash mismatch")
            return False

    except Exception as e:
        print(f"❌ Erreur téléchargement: {e}")
        return False

def send_config_response(client, deployment_id, status, error=None):
    payload = {
        "deployment_id": deployment_id,
        "status": status
    }

    if error:
        payload["error"] = error

    if status == "applied":
        payload["applied_at"] = datetime.utcnow().isoformat() + "Z"

    topic = f"v1/devices/{DEVICE_SERIAL}/config/response"
    client.publish(topic, json.dumps(payload), qos=1)

    print(f"📤 Réponse: {status}")

def publish_connect(client):
    payload = {
        "serial_number": DEVICE_SERIAL,
        "firmware_version": FIRMWARE_VERSION
    }

    topic = f"v1/devices/{DEVICE_SERIAL}/connect"
    client.publish(topic, json.dumps(payload))

def publish_telemetry(client):
    payload = {
        "temperature": 23.5,
        "humidity": 65.2,
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }

    topic = f"v1/devices/{DEVICE_SERIAL}/telemetry"
    client.publish(topic, json.dumps(payload))

    print("📡 Telemetry sent")

# Main
if __name__ == "__main__":
    client = mqtt.Client(client_id=f"device-{DEVICE_SERIAL}")
    client.username_pw_set(DEVICE_SERIAL, "")

    client.on_connect = on_connect
    client.on_message = on_message

    print(f"🚀 Connexion à {MQTT_BROKER}:{MQTT_PORT}...")
    client.connect(MQTT_BROKER, MQTT_PORT, 60)

    # Loop non-bloquant
    client.loop_start()

    try:
        while True:
            publish_telemetry(client)
            time.sleep(30)
    except KeyboardInterrupt:
        print("\n👋 Arrêt...")
        client.loop_stop()
        client.disconnect()
```

---

## Workflow de Déploiement

### Étape par Étape

1. **Admin UI** : Sélectionne appareil + version config → Click "Déployer"

2. **API Backend** :
   ```typescript
   // Création déploiement en BDD
   const { data: deployment } = await supabase
     .from('device_config_deployments')
     .insert({
       device_id,
       config_version_id,
       status: 'pending'
     })

   // Appel send-mqtt
   fetch('/api/config/send-mqtt', {
     method: 'POST',
     body: JSON.stringify({ deployment_id })
   })
   ```

3. **MQTT Broker** : Publie sur `v1/devices/{serial}/config`

4. **Firmware Device** :
   ```cpp
   void onMessageReceived(char* topic, byte* payload, unsigned int length) {
     // Parse payload JSON
     // Envoyer "acknowledged"
     sendConfigResponse(deployment_id, "acknowledged");

     // Télécharger .bin
     bool success = downloadAndApplyFirmware(file_url, file_hash, file_size);

     if (success) {
       // Envoyer "applied"
       sendConfigResponse(deployment_id, "applied");
       ESP.restart();
     } else {
       sendConfigResponse(deployment_id, "failed", "Error message");
     }
   }
   ```

5. **Device Response** : Publie sur `v1/devices/{serial}/config/response`

6. **Broker** : Reçoit response et met à jour BDD
   ```javascript
   await supabase
     .from('device_config_deployments')
     .update({
       status: 'applied',
       applied_at: new Date().toISOString()
     })
     .eq('id', deployment_id)
   ```

7. **Admin UI** : Affiche statut "Applied ✅"

---

## Gestion d'Erreurs

### Erreurs Réseau

```cpp
// Retry téléchargement avec backoff exponentiel
bool downloadWithRetry(String url, int maxRetries = 3) {
  for (int attempt = 0; attempt < maxRetries; attempt++) {
    if (downloadFirmware(url)) {
      return true;
    }

    int delay_ms = 1000 * pow(2, attempt); // 1s, 2s, 4s
    Serial.println("⏳ Retry dans " + String(delay_ms) + "ms...");
    delay(delay_ms);
  }

  return false;
}
```

### Erreurs OTA

```cpp
if (!Update.begin(contentLength)) {
  Serial.println("❌ Update.begin() failed");
  Serial.println("Erreur: " + String(Update.getError()));
  sendConfigResponse(deployment_id, "failed", "Not enough space");
  return false;
}
```

### Watchdog Timer

```cpp
#include <esp_task_wdt.h>

void setup() {
  // Configurer watchdog (60 secondes)
  esp_task_wdt_init(60, true);
  esp_task_wdt_add(NULL);
}

void loop() {
  // Reset watchdog
  esp_task_wdt_reset();

  // Votre code...
}
```

### Rollback Automatique

```cpp
// Sauvegarder version actuelle avant update
String previousVersion = FIRMWARE_VERSION;

// Après redémarrage, vérifier si nouveau firmware fonctionne
void setup() {
  if (firstBootAfterUpdate()) {
    if (systemHealthCheck()) {
      // Tout va bien
      confirmUpdate();
    } else {
      // Problème détecté, rollback
      rollbackToPreviousVersion();
    }
  }
}
```

---

## Sécurité en Production

### 1. MQTT over TLS (Port 8883)

```cpp
#include <WiFiClientSecure.h>

WiFiClientSecure wifiClient;
PubSubClient mqttClient(wifiClient);

void setup() {
  // Charger certificat CA
  wifiClient.setCACert(CA_CERT);

  // Connexion sécurisée
  mqttClient.setServer(MQTT_BROKER, 8883);
}
```

### 2. Authentification JWT

```cpp
const char* DEVICE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";

void connectMQTT() {
  mqttClient.connect(clientId.c_str(), DEVICE_SERIAL, DEVICE_TOKEN);
}
```

### 3. Signature de Firmware

```cpp
// Vérifier signature RSA du firmware
bool verifyFirmwareSignature(uint8_t* firmware, size_t size, String signature) {
  // Utiliser clé publique embarquée
  // Vérifier signature avec mbedtls
  return mbedtls_rsa_pkcs1_verify(...) == 0;
}
```

### 4. Secure Boot

```
# Activer Secure Boot sur ESP32
idf.py menuconfig
# Security features → Enable secure boot
```

### 5. Flash Encryption

```
# Activer Flash Encryption
idf.py menuconfig
# Security features → Enable flash encryption
```

---

## Debugging

### Logs Série

```cpp
// Activer logs détaillés
#define DEBUG 1

#if DEBUG
  #define DEBUG_PRINT(x) Serial.print(x)
  #define DEBUG_PRINTLN(x) Serial.println(x)
#else
  #define DEBUG_PRINT(x)
  #define DEBUG_PRINTLN(x)
#endif
```

### Monitor MQTT (Desktop)

```bash
# S'abonner à tous les topics d'un appareil
mosquitto_sub -h votre-serveur.com -t "v1/devices/ESP32-001/#" -v

# Publier message de test
mosquitto_pub -h votre-serveur.com -t "v1/devices/ESP32-001/config" -m '{"test": true}'
```

### Wireshark

Filtrer trafic MQTT :
```
mqtt
```

### Logs Broker

```bash
# Logs en temps réel
tail -f mqtt-broker.log | grep "ESP32-001"
```

---

## Checklist Avant Production

- [ ] Implémenter MQTT over TLS (port 8883)
- [ ] Activer authentification JWT
- [ ] Tester rollback automatique
- [ ] Configurer watchdog timer
- [ ] Activer Secure Boot (ESP32)
- [ ] Activer Flash Encryption (ESP32)
- [ ] Vérifier signatures firmware
- [ ] Tester avec connexion instable (packet loss)
- [ ] Tester avec faible bande passante
- [ ] Gérer mises à jour pendant panne de courant
- [ ] Logger tous les événements critiques
- [ ] Implémenter métriques de monitoring
- [ ] Documenter format des configs
- [ ] Créer guide de déploiement en masse

---

## Ressources

### Bibliothèques MQTT

- **Arduino/ESP32** : [PubSubClient](https://github.com/knolleary/pubsubclient)
- **ESP32** : [MQTTClient](https://github.com/256dpi/arduino-mqtt)
- **Python** : [paho-mqtt](https://pypi.org/project/paho-mqtt/)
- **C/C++** : [Eclipse Mosquitto](https://mosquitto.org/)

### Documentation

- [MQTT Protocol Specification](http://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html)
- [ESP32 OTA Update](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/system/ota.html)
- [Supabase Storage](https://supabase.com/docs/guides/storage)

---

Pour plus d'informations, consultez :
- [README-ARCHITECTURE.md](./README-ARCHITECTURE.md)
- [README-DATABASE.md](./README-DATABASE.md)
- [README-FEATURES.md](./README-FEATURES.md)
- [README-TESTS.md](./README-TESTS.md)
