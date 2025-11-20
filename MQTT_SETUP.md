# Configuration MQTT pour Cloud Code

## Vue d'Ensemble

Le système utilise MQTT pour la communication en temps réel avec les appareils IoT. Les appareils publient leurs données sur des topics spécifiques, et le serveur Next.js s'y abonne pour stocker les données dans Supabase.

## Architecture

```
┌──────────────────┐
│  Appareil IoT    │
│  (Simulateur)    │
└────────┬─────────┘
         │ MQTT Publish
         │ Topic: devices/{id}/data
         ↓
┌──────────────────┐
│  Broker MQTT     │
│  (Mosquitto)     │
└────────┬─────────┘
         │ Subscribe
         ↓
┌──────────────────┐
│  Next.js API     │
│  /api/mqtt/data  │
└────────┬─────────┘
         │ Insert
         ↓
┌──────────────────┐
│    Supabase      │
│   (PostgreSQL)   │
└──────────────────┘
```

## Installation du Broker MQTT

### Option 1: Installation Locale (macOS)

```bash
# Installer Mosquitto via Homebrew
brew install mosquitto

# Démarrer le service
brew services start mosquitto

# Vérifier que ça fonctionne
mosquitto -v
```

Le broker sera disponible sur `mqtt://localhost:1883`

### Option 2: Utiliser un Broker Public (Pour Tests)

Vous pouvez utiliser un broker public comme:
- `mqtt://test.mosquitto.org:1883`
- `mqtt://broker.hivemq.com:1883`

⚠️ **Note**: Les brokers publics ne sont pas sécurisés. À utiliser uniquement pour le développement.

### Option 3: Docker (Recommandé pour Production)

```bash
# Créer docker-compose.yml
cat > docker-compose.yml << 'EOF'
version: '3'
services:
  mosquitto:
    image: eclipse-mosquitto:latest
    ports:
      - "1883:1883"
      - "9001:9001"
    volumes:
      - ./mosquitto/config:/mosquitto/config
      - ./mosquitto/data:/mosquitto/data
      - ./mosquitto/log:/mosquitto/log
    restart: unless-stopped
EOF

# Créer la configuration
mkdir -p mosquitto/config
cat > mosquitto/config/mosquitto.conf << 'EOF'
listener 1883
allow_anonymous true
persistence true
persistence_location /mosquitto/data/
log_dest file /mosquitto/log/mosquitto.log
EOF

# Démarrer
docker-compose up -d

# Vérifier les logs
docker-compose logs -f mosquitto
```

## Configuration de l'Application

### 1. Variables d'Environnement

Créez un fichier `.env.local`:

```bash
# MQTT Configuration
MQTT_BROKER_URL=mqtt://localhost:1883
# MQTT_USERNAME=your_username  # Optionnel
# MQTT_PASSWORD=your_password  # Optionnel
```

### 2. Installer les Dépendances

```bash
npm install mqtt
```

## Topics MQTT

### Topics Publiés par les Appareils

| Topic | Description | Payload |
|-------|-------------|---------|
| `devices/{id}/data` | Données de mesure | `{ device_id, serial_number, timestamp, data: { temperature, pressure, humidity, pm25, pm10 }, status, battery, signal_strength }` |
| `devices/{id}/status` | Statut de l'appareil | `{ device_id, serial_number, status, timestamp }` |
| `devices/{id}/battery` | Niveau de batterie | `{ device_id, battery, timestamp }` |
| `devices/{id}/alerts` | Alertes | `{ device_id, alert_type, message, timestamp }` |

### Topics pour Commandes (Serveur → Appareil)

| Topic | Description | Payload |
|-------|-------------|---------|
| `devices/{id}/commands` | Commandes | `{ command: 'restart' \| 'calibrate' \| 'update_config', ...params }` |
| `devices/{id}/config` | Configuration | `{ config: {...} }` |

## Utilisation du Simulateur

### 1. Rendre le Script Exécutable

```bash
chmod +x scripts/device-simulator.js
```

### 2. Lancer un Appareil Simulé

```bash
# Avec un ID d'appareil existant en base
node scripts/device-simulator.js <device_id> <serial_number>

# Exemple
node scripts/device-simulator.js abc-123-def SN-2024-001
```

### 3. Lancer Plusieurs Appareils

```bash
# Terminal 1
node scripts/device-simulator.js device-001 SN-2024-001

# Terminal 2
node scripts/device-simulator.js device-002 SN-2024-002

# Terminal 3
node scripts/device-simulator.js device-003 SN-2024-003
```

### 4. Commandes Disponibles

Le simulateur écoute les commandes sur `devices/{id}/commands`:

```bash
# Via MQTT Explorer ou mosquitto_pub
mosquitto_pub -h localhost -t "devices/abc-123/commands" -m '{"command":"restart"}'
mosquitto_pub -h localhost -t "devices/abc-123/commands" -m '{"command":"calibrate"}'
```

## Test du Système MQTT

### 1. Tester le Broker

```bash
# Terminal 1: S'abonner à tous les topics
mosquitto_sub -h localhost -t "devices/#" -v

# Terminal 2: Publier un message test
mosquitto_pub -h localhost -t "devices/test/data" -m '{"test":"hello"}'
```

### 2. Tester avec le Simulateur

```bash
# Lancer le simulateur
node scripts/device-simulator.js test-001 SN-TEST-001

# Observer la sortie:
# ✅ Connected to MQTT broker
# 📡 Subscribed to devices/test-001/commands
# 📤 Sent status: active
# ⏰ Sending data every 10 seconds
# 📤 Sent data: Temp=22.3°C, PM2.5=15.2µg/m³, Battery=87%
```

### 3. Vérifier les Données dans Supabase

```sql
-- Voir les dernières mesures
SELECT * FROM measurements
ORDER BY measured_at DESC
LIMIT 10;

-- Voir le statut des appareils
SELECT id, serial_number, status, battery_level, last_seen
FROM devices
ORDER BY last_seen DESC;
```

## Intégration dans le Dashboard

### 1. Afficher les Données en Temps Réel

Les données MQTT sont automatiquement stockées dans Supabase. Utilisez Supabase Realtime pour les afficher en temps réel:

```typescript
// Dans un composant React
useEffect(() => {
  const channel = supabase
    .channel('measurements')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'measurements'
      },
      (payload) => {
        console.log('New measurement:', payload.new)
        // Mettre à jour le state/UI
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [])
```

### 2. Envoyer des Commandes aux Appareils

```typescript
// API Route: /api/mqtt/command
import { publishToDevice } from '@/lib/mqtt/mqtt-client'

export async function POST(request: Request) {
  const { device_id, command, params } = await request.json()

  publishToDevice(device_id, command, params)

  return Response.json({ success: true })
}
```

## Monitoring et Debugging

### 1. Utiliser MQTT Explorer

Téléchargez [MQTT Explorer](http://mqtt-explorer.com/)

1. Lancez MQTT Explorer
2. Connectez-vous à `localhost:1883`
3. Visualisez tous les messages en temps réel
4. Publiez des messages de test

### 2. Logs du Broker

```bash
# Si installé via Homebrew
tail -f /opt/homebrew/var/log/mosquitto/mosquitto.log

# Si Docker
docker-compose logs -f mosquitto
```

### 3. Logs de l'Application

```bash
# Dans le terminal Next.js, vous verrez:
# ✅ Connected to MQTT broker
# 📡 Subscribed to devices/+/data
# 📥 Received device data: {...}
# ✅ Device data saved to database
```

## Exemples de Payloads

### Données de Mesure

```json
{
  "device_id": "abc-123-def",
  "serial_number": "SN-2024-001",
  "timestamp": "2024-11-06T15:30:00Z",
  "data": {
    "temperature": 22.5,
    "pressure": 1013.25,
    "humidity": 65.3,
    "pm25": 12.4,
    "pm10": 18.7
  },
  "status": "active",
  "battery": 87,
  "signal_strength": -65
}
```

### Commande de Restart

```json
{
  "command": "restart"
}
```

### Commande de Calibration

```json
{
  "command": "calibrate",
  "sensors": ["temperature", "pressure"]
}
```

### Mise à Jour de Configuration

```json
{
  "command": "update_config",
  "config": {
    "sampling_interval": 60,
    "send_interval": 300
  }
}
```

## Sécurité en Production

### 1. Activer l'Authentification

```conf
# mosquitto.conf
allow_anonymous false
password_file /mosquitto/config/passwd
```

```bash
# Créer un utilisateur
mosquitto_passwd -c /mosquitto/config/passwd cloud-code
```

### 2. Utiliser TLS/SSL

```conf
# mosquitto.conf
listener 8883
cafile /mosquitto/certs/ca.crt
certfile /mosquitto/certs/server.crt
keyfile /mosquitto/certs/server.key
```

### 3. Limiter les Permissions

```conf
# mosquitto.conf
acl_file /mosquitto/config/acl.conf
```

```
# acl.conf
user device-001
topic write devices/device-001/#
topic read devices/device-001/commands

user cloud-code-server
topic read devices/#
topic write devices/+/commands
```

## Dépannage

### Problème: Impossible de se connecter au broker

```bash
# Vérifier que le broker est en cours d'exécution
ps aux | grep mosquitto

# Tester la connexion
mosquitto_sub -h localhost -t test -d
```

### Problème: Les données n'arrivent pas dans Supabase

1. Vérifier les logs du serveur Next.js
2. Vérifier que l'API route `/api/mqtt/data` est bien créée
3. Vérifier la table `measurements` dans Supabase
4. Vérifier les permissions RLS

### Problème: Le simulateur ne se connecte pas

```bash
# Vérifier que mqtt est installé
npm list mqtt

# Vérifier l'URL du broker
echo $MQTT_BROKER_URL
```

## Prochaines Étapes

1. ✅ Installer le broker MQTT
2. ✅ Créer les API routes
3. ✅ Tester avec le simulateur
4. ⏳ Afficher les données en temps réel sur le dashboard
5. ⏳ Implémenter l'envoi de commandes depuis l'UI
6. ⏳ Ajouter des graphiques temps réel
7. ⏳ Configurer les alertes automatiques

## Ressources

- [MQTT.org](https://mqtt.org/) - Spécification MQTT
- [Eclipse Mosquitto](https://mosquitto.org/) - Documentation du broker
- [MQTT.js](https://github.com/mqttjs/MQTT.js) - Client MQTT pour Node.js
- [HiveMQ](https://www.hivemq.com/mqtt-essentials/) - Guide MQTT

---

**Le système MQTT est maintenant prêt à l'emploi! 🚀**
