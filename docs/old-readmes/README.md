# Broker MQTT Legend'AIR avec Provisionnement Automatique

Ce broker MQTT implémente un système d'authentification et de provisionnement automatique pour les appareils Legend'AIR.

## 🎯 Fonctionnement

Le broker suit cette logique pour chaque appareil qui se connecte :

```
┌─────────────────────────────────────────────┐
│  Appareil tente de se connecter via MQTT   │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │ Vérifier serial_number│
        │   dans la base       │
        └──────────┬────────────┘
                   │
         ┌─────────┴─────────┐
         │                   │
    ✅ Existe          ❌ N'existe pas
         │                   │
         ▼                   ▼
   ┌──────────┐      ┌──────────────┐
   │Authentifier│      │Créer appareil│
   │& Connecter│      │automatiquement│
   └──────────┘      └───────┬───────┘
                             │
                             ▼
                      ┌─────────────┐
                      │Authentifier │
                      │& Connecter  │
                      └─────────────┘
```

### Provisionnement Automatique

Lorsqu'un appareil **inconnu** se connecte :

1. Le broker crée automatiquement l'appareil avec :
   - `serial_number` : Extrait du topic MQTT
   - `device_id` : UUID généré automatiquement
   - `manufacturer_id` : `dc11d359-fb08-49c2-8e18-a023ac55ba63` (Legend'AIR)
   - `device_profile_id` : `17f51620-4d91-11f0-aeec-095812dd7e78` (Default)
   - `laboratory_id` : `null` (non assigné)
   - `status` : `offline` → `online`
   - `additional_info.auto_provisioned` : `true`

2. Un événement `PROVISIONED` est créé dans `device_lifecycle_events`

3. L'appareil est ensuite authentifié et peut commencer à envoyer des données

## 📦 Installation

### 1. Installer les dépendances Python

```bash
cd /Users/fareskerkeni/Desktop/claude_code/mqtt-broker
pip3 install -r requirements.txt
```

### 2. Configuration Supabase

Créer un fichier `.env` avec vos credentials :

```bash
cd /Users/fareskerkeni/Desktop/claude_code/mqtt-broker
cat > .env << EOF
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
EOF
```

⚠️ **Important** : Utilisez la **Service Role Key**, pas l'anon key !

## 🚀 Utilisation

### Démarrage Automatique avec Next.js

Le broker MQTT se lance **automatiquement** lorsque vous démarrez le serveur Next.js :

```bash
cd /Users/fareskerkeni/Desktop/claude_code
npm run dev
```

Cette commande démarre :
1. ✅ Le broker MQTT (port 1883)
2. ✅ Le serveur Next.js (port 3000)

### Démarrage Manuel (optionnel)

Si vous voulez démarrer uniquement le broker :

```bash
# Charger les variables d'environnement
export $(cat .env | grep -v '^#' | xargs)

# Lancer le broker
python3 broker.py
```

Par défaut, le broker écoute sur :
- **Host** : `0.0.0.0` (toutes les interfaces)
- **Port** : `1883` (MQTT standard)

### Arrêter le broker

Appuyez sur `Ctrl+C` pour arrêter proprement le broker.

Lors de l'arrêt, le broker :
- Déconnecte tous les appareils connectés
- Met à jour leur statut en `offline`
- Crée des événements `DISCONNECTED`

## 📡 Topics MQTT

Le broker écoute sur les topics suivants :

| Topic | Description |
|-------|-------------|
| `v1/devices/{serial}/connect` | Connexion d'un appareil |
| `v1/devices/{serial}/telemetry` | Envoi de données de télémétrie |
| `v1/devices/{serial}/disconnect` | Déconnexion d'un appareil |

### Topics de réponse (ACK)

| Topic | Description |
|-------|-------------|
| `v1/devices/{serial}/connect/ack` | Confirmation de connexion |
| `v1/devices/{serial}/telemetry/ack` | Confirmation de réception |

## 📊 Flux de Données

### 1. Connexion d'un Appareil

**Topic** : `v1/devices/LGD_250031/connect`

**Payload** :
```json
{
  "model": "Legend'AIR V1.0",
  "firmware_version": "1.2.3"
}
```

**Actions du Broker** :
1. Vérifie si `LGD_250031` existe dans la base
2. Si non → Crée l'appareil automatiquement
3. Met à jour le statut en `online`
4. Crée un événement `CONNECTED`
5. Envoie ACK sur `v1/devices/LGD_250031/connect/ack`

**Réponse ACK** :
```json
{
  "status": "connected",
  "device_id": "6b5d6c30-9ab8-11f0-916d-9d77806122a7"
}
```

### 2. Envoi de Télémétrie

**Topic** : `v1/devices/LGD_250031/telemetry`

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

**Actions du Broker** :
1. Vérifie que l'appareil est connecté
2. Insère les données dans `device_telemetry`
3. Met à jour `last_seen`, `last_activity_time`, et `location`
4. Envoie ACK optionnel

### 3. Déconnexion

**Topic** : `v1/devices/LGD_250031/disconnect`

**Actions du Broker** :
1. Met à jour le statut en `offline`
2. Enregistre `last_disconnect_time`
3. Crée un événement `DISCONNECTED`
4. Retire l'appareil du cache de connexions

## 🗄️ Base de Données

### Tables Modifiées

| Table | Action | Données |
|-------|--------|---------|
| `devices` | INSERT/UPDATE | Création d'appareil, statut, timestamps, location |
| `device_telemetry` | INSERT | Données de capteurs |
| `device_lifecycle_events` | INSERT | PROVISIONED, CONNECTED, DISCONNECTED |

### Champs Mis à Jour dans `devices`

```sql
-- À la connexion
status = 'online'
last_connect_time = NOW()
last_activity_time = NOW()

-- À chaque télémétrie
last_seen = timestamp_from_telemetry
last_activity_time = NOW()
location = POINT(longitude, latitude)  -- Si GPS disponible

-- À la déconnexion
status = 'offline'
last_disconnect_time = NOW()
```

## 🔧 Configuration

Vous pouvez modifier les IDs par défaut dans [broker.py](broker.py:28-30) :

```python
# Manufacturer ID par défaut
self.default_manufacturer_id = 'dc11d359-fb08-49c2-8e18-a023ac55ba63'

# Device Profile ID par défaut
self.default_device_profile_id = '17f51620-4d91-11f0-aeec-095812dd7e78'
```

## 📝 Logs

Le broker affiche des logs détaillés :

```
============================================================
🚀 DÉMARRAGE DU BROKER MQTT LEGEND'AIR
============================================================
🌐 Host: 0.0.0.0
🔌 Port: 1883
📊 Supabase: Connecté
🏭 Manufacturer: dc11d359-fb08-49c2-8e18-a023ac55ba63
============================================================

✅ Broker MQTT démarré
📡 En écoute sur les topics MQTT...

============================================================
📨 Message MQTT reçu
   Topic: v1/devices/LGD_250031/connect
   Appareil: LGD_250031
   Action: connect
============================================================
⚠️  Appareil LGD_250031 inconnu - Provisionnement automatique...
📝 Création automatique de l'appareil LGD_250031...
✅ Appareil LGD_250031 créé avec ID: 6b5d6c30-9ab8-11f0-916d-9d77806122a7
✅ Appareil LGD_250031 provisionné et authentifié
🟢 Appareil LGD_250031 connecté
```

## 🔄 Intégration avec le Simulateur

Le simulateur MQTT ([mqtt_device_simulator.py](../simulator/mqtt_device_simulator.py)) se connecte directement à Supabase.

Pour l'utiliser avec ce broker :

1. **Démarrer le broker** :
```bash
cd mqtt-broker
python3 broker.py
```

2. **Modifier le simulateur** pour se connecter au broker MQTT au lieu de Supabase directement

3. **Lancer le simulateur** :
```bash
cd simulator
python3 mqtt_device_simulator.py
```

## 🔐 Sécurité

### Authentification

Actuellement, le broker accepte toutes les connexions et provisionne automatiquement les appareils inconnus.

**Améliorations possibles** :
- Ajouter une authentification par clé API
- Valider les serial_numbers avec un format spécifique
- Limiter le provisionnement automatique à certains réseaux
- Implémenter MQTT avec TLS/SSL (port 8883)

### Permissions Supabase

Le broker utilise la **Service Role Key** qui a tous les droits.

Assurez-vous que :
- La clé est gardée secrète
- Le fichier `.env` n'est jamais commité dans Git
- Les Row Level Security (RLS) policies sont bien configurées

## ⚡ Performance

### Cache de Connexions

Le broker maintient un cache en mémoire des appareils connectés :

```python
self.connected_devices = {
    'LGD_250031': {
        'device_id': '6b5d6c30-9ab8-11f0-916d-9d77806122a7',
        'connected_at': '2025-01-14T15:30:45'
    }
}
```

Cela évite des requêtes répétées à la base de données pour chaque télémétrie.

## 🐛 Debug

Pour voir tous les messages MQTT :

```bash
# Installer mosquitto client
brew install mosquitto  # macOS
# ou
sudo apt-get install mosquitto-clients  # Linux

# Écouter tous les topics
mosquitto_sub -h localhost -p 1883 -t "#" -v
```

## 📚 Références

- [MQTT Protocol](https://mqtt.org/)
- [Paho MQTT Python](https://www.eclipse.org/paho/index.php?page=clients/python/index.php)
- [Supabase Python Client](https://supabase.com/docs/reference/python/introduction)

## 🔄 Développements Futurs

1. ✅ **Provisionnement automatique** : Implémenté !
2. ⏳ **Authentification par certificat** : MQTT TLS
3. ⏳ **QoS 1/2** : Garantie de livraison des messages
4. ⏳ **Messages retained** : Pour garder le dernier état
5. ⏳ **Wildcard topics** : Pour broadcast des commandes
6. ⏳ **Bridge MQTT** : Connexion à d'autres brokers
