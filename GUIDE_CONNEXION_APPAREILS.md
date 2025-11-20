# Guide de Connexion des Appareils IoT à Cloud Code

## Table des matières
1. [Vue d'ensemble du système](#vue-densemble)
2. [Prérequis matériel](#prérequis-matériel)
3. [Architecture de connexion](#architecture)
4. [Configuration de l'appareil](#configuration-appareil)
5. [Code pour ESP32/Arduino](#code-esp32)
6. [Code pour Raspberry Pi](#code-raspberry-pi)
7. [Tests et débogage](#tests)
8. [Sécurité](#sécurité)

---

## 1. Vue d'ensemble du système {#vue-densemble}

Votre application Cloud Code utilise une architecture MQTT pour la communication avec les appareils IoT :

```
[Appareil IoT] --MQTT--> [Broker MQTT] --HTTP--> [API Next.js] ---> [Supabase]
                (port 1883)              (Webhook)              (Database)
```

### Flux de données :
1. L'appareil se connecte au broker MQTT
2. Il publie des messages sur le topic `devices/{serial_number}/telemetry`
3. Le broker envoie les données à votre API Next.js
4. L'API stocke les données dans Supabase
5. Le dashboard affiche les données en temps réel

---

## 2. Prérequis matériel {#prérequis-matériel}

### Option 1 : ESP32 (Recommandé)
- **Matériel** : ESP32 DevKit (15-25€)
- **Capteurs** :
  - DHT22 (Température/Humidité) - 5€
  - BMP280 (Pression atmosphérique) - 3€
  - Module GPS NEO-6M - 10€
- **Connexion** : WiFi intégré
- **Alimentation** : USB ou batterie Li-Po

### Option 2 : Raspberry Pi
- **Matériel** : Raspberry Pi Zero W / 3 / 4 (35-55€)
- **Capteurs** : Identiques à l'ESP32
- **Connexion** : WiFi ou Ethernet
- **Alimentation** : USB-C 5V 3A

### Option 3 : Arduino + Module WiFi
- **Matériel** : Arduino Uno + ESP8266 WiFi Module
- **Limitation** : Moins de mémoire, plus complexe

---

## 3. Architecture de connexion {#architecture}

### Configuration réseau requise

Votre appareil doit pouvoir accéder à :
- **Broker MQTT** : Votre serveur sur le port 1883
- **Internet** : Pour la synchronisation GPS (optionnel)

### Informations de connexion

```
MQTT Broker : Votre IP publique ou nom de domaine
Port        : 1883
Protocole   : MQTT v3.1.1
QoS         : 1 (Au moins une fois)
```

---

## 4. Configuration de l'appareil {#configuration-appareil}

### Étape 1 : Enregistrer l'appareil dans Cloud Code

Avant de connecter un appareil physique, vous devez l'enregistrer dans votre application :

1. Connectez-vous en tant que **Constructeur** (manufacturer@cloudcode.com)
2. Allez dans **Appareils** → **Ajouter un appareil**
3. Remplissez les informations :
   - **Numéro de série** : ESP32-001 (exemple, utilisez un ID unique)
   - **Nom** : Capteur Température Bureau
   - **Modèle** : ESP32-DHT22
   - **Laboratoire** : Assignez à un laboratoire

4. **Important** : Notez le numéro de série, vous en aurez besoin dans le code

---

## 5. Code pour ESP32/Arduino {#code-esp32}

### Installation des bibliothèques

Dans l'IDE Arduino, installez :
- `PubSubClient` (MQTT)
- `ArduinoJson`
- `DHT sensor library`
- `TinyGPSPlus` (si GPS)

### Code complet ESP32

```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

// ===== CONFIGURATION - À MODIFIER =====
const char* WIFI_SSID = "VOTRE_WIFI";
const char* WIFI_PASSWORD = "VOTRE_MOT_DE_PASSE";
const char* MQTT_SERVER = "VOTRE_IP_SERVEUR";  // Ex: 192.168.1.100 ou cloudcode.com
const int MQTT_PORT = 1883;
const char* DEVICE_SERIAL = "ESP32-001";  // Même numéro que dans Cloud Code
// =======================================

// Configuration capteur DHT22
#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

// Configuration GPS (optionnel)
#define GPS_RX 16
#define GPS_TX 17
// Si pas de GPS, mettez des coordonnées fixes :
const float FIXED_LAT = 48.8584;  // Tour Eiffel
const float FIXED_LON = 2.2945;

WiFiClient espClient;
PubSubClient mqtt(espClient);

// Variables
unsigned long lastSend = 0;
const long SEND_INTERVAL = 30000;  // Envoyer toutes les 30 secondes
int batteryLevel = 100;  // Simulé (pour ESP32 sur batterie, lire le pin ADC)

void setup() {
  Serial.begin(115200);
  Serial.println("\n=== Cloud Code IoT Device ===");

  // Initialiser le capteur
  dht.begin();

  // Connexion WiFi
  connectWiFi();

  // Configuration MQTT
  mqtt.setServer(MQTT_SERVER, MQTT_PORT);
  mqtt.setCallback(mqttCallback);

  Serial.println("Setup terminé !");
}

void loop() {
  // Maintenir la connexion
  if (!mqtt.connected()) {
    reconnectMQTT();
  }
  mqtt.loop();

  // Envoyer les données périodiquement
  if (millis() - lastSend > SEND_INTERVAL) {
    sendTelemetry();
    lastSend = millis();
  }
}

void connectWiFi() {
  Serial.print("Connexion WiFi...");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWiFi connecté !");
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
}

void reconnectMQTT() {
  while (!mqtt.connected()) {
    Serial.print("Connexion MQTT...");

    String clientId = "ESP32-" + String(DEVICE_SERIAL);

    if (mqtt.connect(clientId.c_str())) {
      Serial.println("Connecté !");

      // S'abonner aux commandes (optionnel)
      String cmdTopic = "devices/" + String(DEVICE_SERIAL) + "/commands";
      mqtt.subscribe(cmdTopic.c_str());

    } else {
      Serial.print("Échec, rc=");
      Serial.print(mqtt.state());
      Serial.println(" Nouvelle tentative dans 5s...");
      delay(5000);
    }
  }
}

void sendTelemetry() {
  // Lire les capteurs
  float temp = dht.readTemperature();
  float humidity = dht.readHumidity();

  // Vérifier les erreurs de lecture
  if (isnan(temp) || isnan(humidity)) {
    Serial.println("Erreur lecture DHT22 !");
    return;
  }

  // Créer le message JSON
  StaticJsonDocument<256> doc;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["temperature"] = temp;
  doc["humidity"] = humidity;
  doc["battery_level"] = batteryLevel;
  doc["latitude"] = FIXED_LAT;
  doc["longitude"] = FIXED_LON;
  doc["timestamp"] = millis();

  // Convertir en string
  char jsonBuffer[256];
  serializeJson(doc, jsonBuffer);

  // Publier sur MQTT
  String topic = "devices/" + String(DEVICE_SERIAL) + "/telemetry";

  if (mqtt.publish(topic.c_str(), jsonBuffer, true)) {
    Serial.println("✓ Données envoyées :");
    Serial.println(jsonBuffer);
  } else {
    Serial.println("✗ Échec envoi données");
  }

  // Simuler la décharge de batterie
  if (batteryLevel > 0) batteryLevel--;
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Message reçu [");
  Serial.print(topic);
  Serial.print("] : ");

  String message;
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.println(message);

  // Traiter les commandes ici
  // Ex: {"command": "restart"}, {"command": "update_interval", "value": 60}
}
```

### Schéma de câblage ESP32 + DHT22

```
ESP32          DHT22
-----          -----
3.3V    --->   VCC
GND     --->   GND
GPIO4   --->   DATA

(Ajouter une résistance 10kΩ entre VCC et DATA)
```

---

## 6. Code pour Raspberry Pi {#code-raspberry-pi}

### Installation Python

```bash
# Installer les dépendances
sudo apt-get update
sudo apt-get install python3-pip

# Installer les bibliothèques
pip3 install paho-mqtt
pip3 install Adafruit_DHT
pip3 install gps  # Si module GPS
```

### Code Python complet

```python
#!/usr/bin/env python3
"""
Cloud Code IoT Device - Raspberry Pi
"""

import time
import json
import paho.mqtt.client as mqtt
import Adafruit_DHT
from datetime import datetime

# ===== CONFIGURATION - À MODIFIER =====
WIFI_CONNECTED = True  # Vérifier que le Pi est connecté au WiFi
MQTT_SERVER = "VOTRE_IP_SERVEUR"
MQTT_PORT = 1883
DEVICE_SERIAL = "RPI-001"

# Capteur DHT22
DHT_SENSOR = Adafruit_DHT.DHT22
DHT_PIN = 4

# GPS (coordonnées fixes si pas de module GPS)
FIXED_LAT = 48.8584
FIXED_LON = 2.2945

# Intervalle d'envoi (secondes)
SEND_INTERVAL = 30
# =======================================

class CloudCodeDevice:
    def __init__(self):
        self.client = mqtt.Client(f"RaspberryPi-{DEVICE_SERIAL}")
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        self.battery_level = 100  # À adapter avec un module de lecture batterie

    def on_connect(self, client, userdata, flags, rc):
        if rc == 0:
            print("✓ Connecté au broker MQTT")
            # S'abonner aux commandes
            topic = f"devices/{DEVICE_SERIAL}/commands"
            client.subscribe(topic)
            print(f"✓ Abonné à {topic}")
        else:
            print(f"✗ Échec connexion, code: {rc}")

    def on_message(self, client, userdata, msg):
        print(f"Message reçu [{msg.topic}]: {msg.payload.decode()}")
        # Traiter les commandes ici

    def read_sensors(self):
        """Lire les données des capteurs"""
        humidity, temperature = Adafruit_DHT.read_retry(DHT_SENSOR, DHT_PIN)

        if humidity is not None and temperature is not None:
            return {
                'temperature': round(temperature, 2),
                'humidity': round(humidity, 2),
                'valid': True
            }
        else:
            print("✗ Erreur lecture DHT22")
            return {'valid': False}

    def send_telemetry(self):
        """Envoyer les données de télémétrie"""
        sensor_data = self.read_sensors()

        if not sensor_data['valid']:
            return False

        # Créer le message
        payload = {
            'serial_number': DEVICE_SERIAL,
            'temperature': sensor_data['temperature'],
            'humidity': sensor_data['humidity'],
            'battery_level': self.battery_level,
            'latitude': FIXED_LAT,
            'longitude': FIXED_LON,
            'timestamp': datetime.now().isoformat()
        }

        # Publier
        topic = f"devices/{DEVICE_SERIAL}/telemetry"
        result = self.client.publish(topic, json.dumps(payload), qos=1)

        if result.rc == mqtt.MQTT_ERR_SUCCESS:
            print(f"✓ Données envoyées: {json.dumps(payload, indent=2)}")
            return True
        else:
            print(f"✗ Échec envoi données")
            return False

    def run(self):
        """Boucle principale"""
        print("=== Cloud Code IoT Device - Raspberry Pi ===")
        print(f"Série: {DEVICE_SERIAL}")
        print(f"Serveur: {MQTT_SERVER}:{MQTT_PORT}")

        # Connexion au broker
        try:
            self.client.connect(MQTT_SERVER, MQTT_PORT, 60)
            self.client.loop_start()
        except Exception as e:
            print(f"✗ Erreur connexion: {e}")
            return

        print("✓ Démarrage de la boucle de collecte...")

        try:
            while True:
                self.send_telemetry()

                # Simuler décharge batterie
                if self.battery_level > 0:
                    self.battery_level -= 1

                time.sleep(SEND_INTERVAL)

        except KeyboardInterrupt:
            print("\n✓ Arrêt du programme")
            self.client.loop_stop()
            self.client.disconnect()

if __name__ == "__main__":
    device = CloudCodeDevice()
    device.run()
```

### Lancer au démarrage

Créer un service systemd :

```bash
sudo nano /etc/systemd/system/cloudcode-device.service
```

```ini
[Unit]
Description=Cloud Code IoT Device
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/cloudcode
ExecStart=/usr/bin/python3 /home/pi/cloudcode/device.py
Restart=always

[Install]
WantedBy=multi-user.target
```

Activer le service :

```bash
sudo systemctl enable cloudcode-device
sudo systemctl start cloudcode-device
sudo systemctl status cloudcode-device
```

---

## 7. Tests et débogage {#tests}

### Vérifier la connexion réseau

```bash
# Tester la connexion au broker MQTT
mosquitto_sub -h VOTRE_IP_SERVEUR -p 1883 -t "devices/#" -v
```

### Vérifier les logs

**ESP32** : Moniteur série (115200 baud)
**Raspberry Pi** :
```bash
sudo journalctl -u cloudcode-device -f
```

### Tester manuellement avec MQTT

```bash
# Publier un message test
mosquitto_pub -h VOTRE_IP_SERVEUR -p 1883 \
  -t "devices/TEST-001/telemetry" \
  -m '{"serial_number":"TEST-001","temperature":25.5,"humidity":60,"battery_level":85,"latitude":48.8584,"longitude":2.2945}'
```

### Vérifier dans Cloud Code

1. Connectez-vous à votre application
2. Allez dans **Dashboard** → vérifiez que les nouvelles mesures apparaissent
3. Allez dans **Carte** → vérifiez que l'appareil apparaît avec sa position GPS
4. Allez dans **Analyses** → vérifiez les graphiques

---

## 8. Sécurité {#sécurité}

### Recommandations pour la production

1. **Utiliser MQTT avec TLS** (port 8883)
   ```cpp
   // ESP32
   WiFiClientSecure espClient;
   espClient.setCACert(ca_cert);
   ```

2. **Authentification MQTT**
   ```cpp
   mqtt.connect(clientId, "username", "password");
   ```

3. **Chiffrer les données sensibles**
   - Ne jamais envoyer de mots de passe en clair
   - Utiliser des tokens JWT pour l'authentification

4. **Filtrage IP**
   - Restreindre l'accès au broker MQTT par IP
   - Utiliser un VPN si les appareils sont distants

5. **Rotation des identifiants**
   - Changer régulièrement les mots de passe
   - Utiliser des certificats avec expiration

---

## Annexe : Format des messages MQTT

### Topic de télémétrie
```
devices/{serial_number}/telemetry
```

### Format JSON attendu
```json
{
  "serial_number": "ESP32-001",
  "temperature": 25.5,
  "humidity": 60.2,
  "battery_level": 85,
  "latitude": 48.8584,
  "longitude": 2.2945,
  "timestamp": 1699564800000
}
```

### Topic de commandes (optionnel)
```
devices/{serial_number}/commands
```

### Exemples de commandes
```json
{"command": "restart"}
{"command": "update_interval", "value": 60}
{"command": "calibrate_sensor"}
```

---

## Support

Pour toute question :
- Email : support@cloudcode.com
- Documentation API : https://votre-domaine.com/api/docs
- GitHub : https://github.com/votre-repo/cloud-code

---

**Version** : 1.0
**Date** : Novembre 2024
**Auteur** : Cloud Code Team
