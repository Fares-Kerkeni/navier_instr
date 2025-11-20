# Configuration des Appareils Legend'AIR Physiques

Ce guide explique comment configurer les vrais appareils Legend'AIR pour qu'ils se connectent au broker MQTT CloudCode et envoient leurs données de télémétrie.

## 📋 Prérequis

Avant de configurer un appareil physique, assurez-vous que :

1. ✅ Le broker MQTT est démarré (automatiquement avec `npm run dev`)
2. ✅ L'appareil est accessible sur le réseau
3. ✅ Vous avez les credentials d'administration de l'appareil
4. ✅ Vous connaissez le numéro de série de l'appareil

## 🔧 Configuration Réseau

### Adresse du Broker MQTT

Le broker MQTT écoute sur :

| Environnement | Host | Port |
|---------------|------|------|
| **Développement local** | `localhost` ou `127.0.0.1` | `1883` |
| **Réseau local (LAN)** | Adresse IP de votre serveur | `1883` |
| **Production** | Domaine ou IP publique | `1883` |

### Trouver l'adresse IP de votre serveur

```bash
# macOS / Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Exemple de sortie :
# inet 192.168.1.100 netmask 0xffffff00 broadcast 192.168.1.255
```

L'adresse IP à utiliser est **192.168.1.100** (dans cet exemple).

## 📡 Topics MQTT pour les Appareils

Les appareils doivent publier sur les topics suivants :

### 1. Connexion (Connection)

**Topic** : `v1/devices/{SERIAL_NUMBER}/connect`

**Payload** :
```json
{
  "model": "Legend'AIR V1.0",
  "firmware_version": "1.2.3"
}
```

**Exemple** : Pour l'appareil `LGD_250088`
```
Topic: v1/devices/LGD_250088/connect
Payload: {"model":"Legend'AIR V1.0","firmware_version":"1.2.3"}
```

**Réponse ACK** : `v1/devices/{SERIAL_NUMBER}/connect/ack`
```json
{
  "status": "connected",
  "device_id": "01aa0fb0-9157-11f0-916d-9d77806122a7"
}
```

### 2. Télémétrie (Telemetry)

**Topic** : `v1/devices/{SERIAL_NUMBER}/telemetry`

**Payload** :
```json
{
  "ts": 1736867445000,
  "temperature": 22.5,
  "humidity": 45.3,
  "pressure": 1013.2,
  "flow_rate": 28.5,
  "battery_level": 87.0,
  "latitude": 48.8566,
  "longitude": 2.3522,
  "air_quality_index": 45,
  "particle_count": 1200
}
```

**Format court (abréviations)** :
```json
{
  "ts": 1736867445000,
  "tmp": 22.5,
  "hum": 45.3,
  "prs": 1013.2,
  "flw": 28.5,
  "bat": 87.0,
  "lat": 48.8566,
  "lon": 2.3522,
  "aqi": 45,
  "pct": 1200
}
```

**Fréquence d'envoi** : Toutes les 10 secondes

### 3. Déconnexion (Disconnection)

**Topic** : `v1/devices/{SERIAL_NUMBER}/disconnect`

**Payload** : (optionnel)
```json
{
  "reason": "shutdown"
}
```

## 🔑 Authentification et Provisionnement

### Appareil Déjà en Base de Données

Si l'appareil existe déjà dans la base de données :

1. Le broker vérifie le `serial_number`
2. Authentifie l'appareil automatiquement
3. Met à jour le statut en `online`
4. Crée un événement `CONNECTED`
5. Autorise l'envoi de télémétrie

### Nouvel Appareil (Auto-Provisioning)

Si l'appareil n'existe pas dans la base de données :

1. Le broker détecte un appareil inconnu
2. **Crée automatiquement** l'appareil avec :
   - `device_id` : UUID généré
   - `serial_number` : Extrait du topic
   - `manufacturer_id` : `dc11d359-fb08-49c2-8e18-a023ac55ba63` (Legend'AIR)
   - `laboratory_id` : `null` (non assigné)
   - `status` : `online`
   - `additional_info.auto_provisioned` : `true`
3. Crée un événement `PROVISIONED`
4. Authentifie et connecte l'appareil
5. Autorise l'envoi de télémétrie

⚠️ **Important** : L'appareil doit être assigné à un laboratoire manuellement par un administrateur avant de pouvoir être utilisé pour des prélèvements réels.

## 📝 Format des Données de Télémétrie

### Champs Obligatoires

| Champ | Type | Description | Unité |
|-------|------|-------------|-------|
| `ts` | `number` | Timestamp UNIX en millisecondes | ms |

### Champs Optionnels

| Champ | Abréviation | Type | Description | Unité | Plage |
|-------|-------------|------|-------------|-------|-------|
| `temperature` | `tmp` | `number` | Température | °C | -40 à 85 |
| `humidity` | `hum` | `number` | Humidité relative | % | 0 à 100 |
| `pressure` | `prs` | `number` | Pression atmosphérique | hPa | 300 à 1100 |
| `flow_rate` | `flw` | `number` | Débit d'air | L/min | 0 à 200 |
| `battery_level` | `bat` | `number` | Niveau de batterie | % | 0 à 100 |
| `latitude` | `lat` | `number` | Latitude GPS | degrés | -90 à 90 |
| `longitude` | `lon` | `number` | Longitude GPS | degrés | -180 à 180 |
| `air_quality_index` | `aqi` | `number` | Indice de qualité de l'air | AQI | 0 à 500 |
| `particle_count` | `pct` | `number` | Comptage de particules | p/m³ | 0 à 100000 |

## 🔌 Exemple de Code pour Appareils (ESP32, Arduino, etc.)

### Configuration WiFi et MQTT

```cpp
#include <WiFi.h>
#include <PubSubClient.h>

// Configuration WiFi
const char* ssid = "VOTRE_SSID";
const char* password = "VOTRE_MOT_DE_PASSE";

// Configuration MQTT
const char* mqtt_server = "192.168.1.100";  // IP du serveur
const int mqtt_port = 1883;
const char* device_serial = "LGD_250088";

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
  Serial.println("WiFi connecté !");

  // Configuration MQTT
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void callback(char* topic, byte* payload, unsigned int length) {
  // Traiter les messages ACK
  Serial.print("Message reçu [");
  Serial.print(topic);
  Serial.print("]: ");

  for (int i = 0; i < length; i++) {
    Serial.print((char)payload[i]);
  }
  Serial.println();
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Connexion MQTT...");

    if (client.connect(device_serial)) {
      Serial.println("connecté !");

      // S'abonner aux ACK
      String ack_topic = "v1/devices/" + String(device_serial) + "/connect/ack";
      client.subscribe(ack_topic.c_str());

      // Envoyer message de connexion
      String connect_topic = "v1/devices/" + String(device_serial) + "/connect";
      String connect_payload = "{\"model\":\"Legend'AIR V1.0\",\"firmware_version\":\"1.2.3\"}";
      client.publish(connect_topic.c_str(), connect_payload.c_str());

    } else {
      Serial.print("échec, rc=");
      Serial.print(client.state());
      Serial.println(" réessai dans 5s");
      delay(5000);
    }
  }
}

void sendTelemetry() {
  if (!client.connected()) {
    reconnect();
  }

  // Lire les capteurs
  float temperature = readTemperature();
  float humidity = readHumidity();
  float pressure = readPressure();
  float flow_rate = readFlowRate();
  float battery = readBattery();

  // Construire le payload
  String telemetry_topic = "v1/devices/" + String(device_serial) + "/telemetry";
  String telemetry_payload = "{";
  telemetry_payload += "\"ts\":" + String(millis());
  telemetry_payload += ",\"tmp\":" + String(temperature, 2);
  telemetry_payload += ",\"hum\":" + String(humidity, 2);
  telemetry_payload += ",\"prs\":" + String(pressure, 2);
  telemetry_payload += ",\"flw\":" + String(flow_rate, 2);
  telemetry_payload += ",\"bat\":" + String(battery, 2);
  telemetry_payload += "}";

  // Publier
  client.publish(telemetry_topic.c_str(), telemetry_payload.c_str());
  Serial.println("Télémétrie envoyée");
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Envoyer télémétrie toutes les 10 secondes
  static unsigned long lastSend = 0;
  if (millis() - lastSend > 10000) {
    sendTelemetry();
    lastSend = millis();
  }
}
```

## 🔒 Sécurité

### Production

Pour la production, il est recommandé de :

1. **Utiliser MQTT avec TLS/SSL** (port 8883)
2. **Ajouter une authentification** par username/password ou certificat
3. **Utiliser un reverse proxy** (Nginx) avec certificat SSL
4. **Limiter les connexions** par adresse IP ou réseau

### Exemple de configuration TLS (à venir)

```cpp
// Configuration TLS
const char* mqtt_server = "mqtt.cloudcode.com";
const int mqtt_port = 8883;
const char* mqtt_user = "LGD_250088";
const char* mqtt_password = "device_secret_token";

// Certificat CA
const char* ca_cert = \
"-----BEGIN CERTIFICATE-----\n" \
"...\n" \
"-----END CERTIFICATE-----\n";
```

## 📊 Monitoring

### Vérifier la Connexion

Dans les logs du broker, vous devriez voir :

```
============================================================
📨 Message MQTT reçu
   Topic: v1/devices/LGD_250088/connect
   Appareil: LGD_250088
   Action: connect
============================================================
✅ Appareil LGD_250088 authentifié (ID: 01aa0fb0-9157-11f0-916d-9d77806122a7)
🟢 Appareil LGD_250088 connecté
```

### Dashboard CloudCode

1. Connectez-vous à CloudCode
2. Allez dans **Appareils** → **Liste des appareils**
3. Vérifiez que l'appareil apparaît avec le statut **🟢 Online**
4. Cliquez sur l'appareil pour voir les données de télémétrie en temps réel

## 🐛 Dépannage

### L'appareil ne se connecte pas

**Vérifier** :
1. Le broker MQTT est démarré : `ps aux | grep broker.py`
2. Le port 1883 est ouvert : `netstat -an | grep 1883`
3. L'appareil peut ping le serveur : `ping 192.168.1.100`
4. Les credentials WiFi sont corrects
5. Les logs du broker pour voir les erreurs

### L'appareil se connecte mais pas de données

**Vérifier** :
1. Les topics MQTT sont corrects
2. Le format JSON du payload est valide
3. Le timestamp `ts` est présent
4. L'appareil est bien dans le cache de connexions
5. Les logs du broker lors de l'envoi de télémétrie

### L'appareil se déconnecte constamment

**Causes possibles** :
1. Problème de WiFi
2. Timeout MQTT trop court
3. Keep-alive MQTT mal configuré
4. Conflit de client ID (deux appareils avec le même serial)

**Solution** :
```cpp
// Augmenter le keep-alive à 60 secondes
client.setKeepAlive(60);

// Augmenter le buffer
client.setBufferSize(512);
```

## 📚 Ressources

- [MQTT Protocol Specification](https://mqtt.org/mqtt-specification/)
- [ESP32 MQTT Examples](https://github.com/espressif/arduino-esp32/tree/master/libraries/PubSubClient)
- [Arduino PubSubClient Library](https://pubsubclient.knolleary.net/)

## 🔄 Mise à Jour Firmware (Over-The-Air)

### Logique de Mise à Jour

Le constructeur peut envoyer une nouvelle version du firmware aux appareils :

1. **Upload du binaire** dans CloudCode (interface constructeur)
2. **Sélection des appareils** à mettre à jour
3. **Publication MQTT** sur le topic `v1/devices/{SERIAL}/firmware/update`
4. **Téléchargement** du binaire par l'appareil
5. **Installation** et redémarrage
6. **Vérification** de la version après redémarrage

### Topic pour OTA

**Topic de commande** : `v1/devices/{SERIAL}/firmware/update`

**Payload** :
```json
{
  "version": "1.3.0",
  "url": "https://cloudcode.com/firmware/legendair-v1.3.0.bin",
  "checksum": "sha256:abcdef123456...",
  "size": 524288
}
```

**Topic de progression** : `v1/devices/{SERIAL}/firmware/progress`

**Payload** :
```json
{
  "status": "downloading",
  "progress": 45,
  "current_version": "1.2.3",
  "target_version": "1.3.0"
}
```

⚠️ **Note** : La fonctionnalité OTA sera implémentée ultérieurement.

## 📞 Support

Pour toute question technique sur la configuration des appareils, contactez :
- **Email** : support@cloudcode.com
- **Documentation** : https://docs.cloudcode.com/devices
