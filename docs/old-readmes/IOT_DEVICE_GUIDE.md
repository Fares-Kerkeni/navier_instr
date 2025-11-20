# Guide Intégration Appareils IoT - Cloud Code

## Introduction

Ce guide explique comment connecter vos appareils de prélèvement d'air à la plateforme Cloud Code via MQTT.

## Configuration MQTT

### Informations de Connexion

\`\`\`
Broker URL: mqtt://broker.cloudcode.com:1883
SSL URL: mqtts://broker.cloudcode.com:8883 (Production)
Username: Fourni lors de l'enregistrement
Password: Fourni lors de l'enregistrement
Client ID: devices/{serial_number}
\`\`\`

## Topics MQTT

### Topics de Publication (Device → Cloud)

#### 1. Données de Mesure
**Topic:** \`devices/{device_id}/data\`

Publier les données de mesure toutes les X secondes (configurable).

**Payload JSON:**
\`\`\`json
{
  "timestamp": "2024-11-06T13:30:00Z",
  "flow_rate": 2.5,
  "temperature": 22.4,
  "pressure": 1013.25,
  "humidity": 45.2,
  "battery_level": 87,
  "sampling_duration": 3600,
  "volume_sampled": 150.5,
  "filter_pressure_drop": 12.3
}
\`\`\`

**Fréquence recommandée:** 30-60 secondes

#### 2. Statut de l'Appareil
**Topic:** \`devices/{device_id}/status\`

Publier le statut général de l'appareil.

**Payload JSON:**
\`\`\`json
{
  "status": "active",
  "timestamp": "2024-11-06T13:30:00Z",
  "firmware_version": "1.2.3",
  "location": {
    "latitude": 48.8566,
    "longitude": 2.3522
  }
}
\`\`\`

**Status possibles:**
- \`active\` : Appareil en fonctionnement normal
- \`offline\` : Appareil hors ligne
- \`maintenance\` : En maintenance
- \`error\` : Erreur détectée

**Fréquence:** Tous les changements de statut + heartbeat toutes les 5 minutes

#### 3. Événements
**Topic:** \`devices/{device_id}/events\`

Publier les événements importants.

**Payload JSON:**
\`\`\`json
{
  "event_type": "measurement",
  "severity": "info",
  "title": "Échantillonnage terminé",
  "description": "Prélèvement de 150L complété avec succès",
  "timestamp": "2024-11-06T13:30:00Z"
}
\`\`\`

**Types d'événements:**
- \`connection\` : Connexion au réseau
- \`disconnection\` : Déconnexion
- \`measurement\` : Mesure effectuée
- \`alert\` : Alerte levée
- \`maintenance\` : Maintenance effectuée
- \`firmware_update\` : Mise à jour firmware
- \`config_change\` : Changement de configuration

**Severity:**
- \`info\` : Information
- \`warning\` : Avertissement
- \`error\` : Erreur
- \`critical\` : Critique

#### 4. Alertes
**Topic:** \`devices/{device_id}/alerts\`

Publier les alertes nécessitant une attention.

**Payload JSON:**
\`\`\`json
{
  "severity": "warning",
  "title": "Batterie faible",
  "message": "Niveau de batterie à 15%",
  "timestamp": "2024-11-06T13:30:00Z"
}
\`\`\`

### Topics de Souscription (Cloud → Device)

#### 1. Commandes
**Topic:** \`devices/{device_id}/commands\`

Recevoir des commandes du cloud.

**Payload JSON:**
\`\`\`json
{
  "command": "start_sampling",
  "parameters": {
    "duration": 3600,
    "flow_rate": 2.5
  },
  "timestamp": "2024-11-06T13:30:00Z"
}
\`\`\`

**Commandes supportées:**
- \`restart\` : Redémarrer l'appareil
- \`update_config\` : Mettre à jour la configuration
- \`update_firmware\` : Mettre à jour le firmware
- \`start_sampling\` : Démarrer un prélèvement
- \`stop_sampling\` : Arrêter le prélèvement
- \`calibrate\` : Lancer la calibration

#### 2. Configuration
**Topic:** \`devices/{device_id}/config\`

Recevoir des mises à jour de configuration.

**Payload JSON:**
\`\`\`json
{
  "sampling_interval": 60,
  "flow_rate": 2.5,
  "temperature_threshold": 35.0,
  "battery_alert_level": 20
}
\`\`\`

#### 3. Mise à jour Firmware
**Topic:** \`devices/{device_id}/firmware\`

Recevoir les informations de mise à jour firmware.

**Payload JSON:**
\`\`\`json
{
  "version": "1.3.0",
  "url": "https://storage.cloudcode.com/firmware/v1.3.0.bin",
  "checksum": "sha256:abc123...",
  "size": 524288
}
\`\`\`

## Exemple de Code

### Arduino/ESP32

\`\`\`cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* mqtt_server = "broker.cloudcode.com";
const int mqtt_port = 1883;
const char* mqtt_user = "YOUR_DEVICE_USERNAME";
const char* mqtt_password = "YOUR_DEVICE_PASSWORD";

const char* device_id = "YOUR_DEVICE_ID";

WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);

  // Connexion WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("WiFi connected");

  // Connexion MQTT
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);

  reconnect();

  // S'abonner aux commandes
  String commandTopic = "devices/" + String(device_id) + "/commands";
  client.subscribe(commandTopic.c_str());
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Connecting to MQTT...");
    String clientId = "devices/" + String(device_id);

    if (client.connect(clientId.c_str(), mqtt_user, mqtt_password)) {
      Serial.println("connected");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      delay(5000);
    }
  }
}

void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Message received on ");
  Serial.println(topic);

  // Parser le JSON
  StaticJsonDocument<256> doc;
  deserializeJson(doc, payload, length);

  String command = doc["command"];

  if (command == "start_sampling") {
    // Démarrer le prélèvement
    startSampling();
  } else if (command == "stop_sampling") {
    // Arrêter le prélèvement
    stopSampling();
  }
}

void publishData(float flowRate, float temperature, float pressure) {
  String topic = "devices/" + String(device_id) + "/data";

  StaticJsonDocument<256> doc;
  doc["timestamp"] = getISOTimestamp();
  doc["flow_rate"] = flowRate;
  doc["temperature"] = temperature;
  doc["pressure"] = pressure;
  doc["battery_level"] = getBatteryLevel();

  char buffer[256];
  serializeJson(doc, buffer);

  client.publish(topic.c_str(), buffer);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Publier les données toutes les 30 secondes
  static unsigned long lastPublish = 0;
  if (millis() - lastPublish > 30000) {
    float flowRate = readFlowRate();
    float temperature = readTemperature();
    float pressure = readPressure();

    publishData(flowRate, temperature, pressure);
    lastPublish = millis();
  }
}
\`\`\`

### Python (Raspberry Pi)

\`\`\`python
import paho.mqtt.client as mqtt
import json
import time
from datetime import datetime

# Configuration
BROKER = "broker.cloudcode.com"
PORT = 1883
USERNAME = "YOUR_DEVICE_USERNAME"
PASSWORD = "YOUR_DEVICE_PASSWORD"
DEVICE_ID = "YOUR_DEVICE_ID"

# Callback de connexion
def on_connect(client, userdata, flags, rc):
    print(f"Connected with result code {rc}")

    # S'abonner aux commandes
    client.subscribe(f"devices/{DEVICE_ID}/commands")
    client.subscribe(f"devices/{DEVICE_ID}/config")
    client.subscribe(f"devices/{DEVICE_ID}/firmware")

# Callback de réception de message
def on_message(client, userdata, msg):
    print(f"Message received on {msg.topic}")
    payload = json.loads(msg.payload)

    if "commands" in msg.topic:
        handle_command(payload)
    elif "config" in msg.topic:
        handle_config(payload)
    elif "firmware" in msg.topic:
        handle_firmware(payload)

def handle_command(payload):
    command = payload.get("command")

    if command == "start_sampling":
        print("Starting sampling...")
        # Implémenter la logique
    elif command == "stop_sampling":
        print("Stopping sampling...")
        # Implémenter la logique

def publish_data(client, flow_rate, temperature, pressure):
    topic = f"devices/{DEVICE_ID}/data"

    payload = {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "flow_rate": flow_rate,
        "temperature": temperature,
        "pressure": pressure,
        "battery_level": get_battery_level(),
        "humidity": get_humidity()
    }

    client.publish(topic, json.dumps(payload))
    print(f"Published data to {topic}")

def publish_status(client, status="active"):
    topic = f"devices/{DEVICE_ID}/status"

    payload = {
        "status": status,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "firmware_version": "1.2.3"
    }

    client.publish(topic, json.dumps(payload))

# Créer le client MQTT
client = mqtt.Client(client_id=f"devices/{DEVICE_ID}")
client.username_pw_set(USERNAME, PASSWORD)
client.on_connect = on_connect
client.on_message = on_message

# Connexion
client.connect(BROKER, PORT, 60)

# Boucle principale
client.loop_start()

try:
    while True:
        # Lire les capteurs
        flow_rate = read_flow_rate()
        temperature = read_temperature()
        pressure = read_pressure()

        # Publier les données
        publish_data(client, flow_rate, temperature, pressure)

        # Attendre 30 secondes
        time.sleep(30)

except KeyboardInterrupt:
    print("Stopping...")
    publish_status(client, "offline")
    client.loop_stop()
    client.disconnect()
\`\`\`

## Bonnes Pratiques

### 1. QoS (Quality of Service)

- **QoS 0** : Pour les données fréquentes (mesures)
- **QoS 1** : Pour les alertes et événements importants
- **QoS 2** : Pour les commandes critiques

### 2. Retained Messages

Utiliser \`retain=true\` pour le statut de l'appareil afin que les nouveaux abonnés reçoivent immédiatement le dernier statut.

### 3. Last Will and Testament (LWT)

Configurer un LWT pour notifier automatiquement la déconnexion :

\`\`\`python
client.will_set(
    f"devices/{DEVICE_ID}/status",
    json.dumps({"status": "offline", "timestamp": datetime.utcnow().isoformat()}),
    qos=1,
    retain=True
)
\`\`\`

### 4. Reconnexion Automatique

Implémenter une logique de reconnexion avec backoff exponentiel en cas de déconnexion.

### 5. Validation des Données

Valider les données avant publication pour éviter les erreurs :
- Vérifier les plages de valeurs
- Vérifier le format JSON
- Gérer les erreurs de capteurs

### 6. Sécurité

- Utiliser TLS/SSL en production (\`mqtts://\`)
- Ne jamais hard-coder les credentials
- Utiliser des certificats pour l'authentification

## Debugging

### Tester la Connexion

\`\`\`bash
# Publier un message de test
mosquitto_pub -h broker.cloudcode.com -p 1883 \\
  -u YOUR_USERNAME -P YOUR_PASSWORD \\
  -t "devices/TEST_DEVICE/data" \\
  -m '{"temperature": 25.5, "timestamp": "2024-11-06T13:30:00Z"}'

# S'abonner à tous les messages d'un appareil
mosquitto_sub -h broker.cloudcode.com -p 1883 \\
  -u YOUR_USERNAME -P YOUR_PASSWORD \\
  -t "devices/TEST_DEVICE/#" -v
\`\`\`

### Outils de Debug

- **MQTT Explorer** : GUI pour explorer les topics
- **mosquitto_pub/sub** : Outils en ligne de commande
- **Wireshark** : Pour analyser le trafic MQTT

## Support

Pour toute question ou problème :
- Documentation : [https://docs.cloudcode.com](https://docs.cloudcode.com)
- Email : support@cloudcode.com
- GitHub Issues : [https://github.com/cloudcode/issues](https://github.com/cloudcode/issues)
