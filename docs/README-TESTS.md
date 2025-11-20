# README - Tests et Appareils Fictifs

## Vue d'Ensemble

Ce document explique comment utiliser les scripts de test pour simuler des appareils IoT et tester le système de déploiement de configurations sans avoir besoin d'appareils physiques.

---

## Table des Matières

1. [Scripts de Test Disponibles](#scripts-de-test-disponibles)
2. [Simulateur d'Appareil Complet](#simulateur-dappareil-complet)
3. [Test de Déploiement](#test-de-déploiement)
4. [Test de Connexion MQTT](#test-de-connexion-mqtt)
5. [Scénarios de Test](#scénarios-de-test)
6. [Création de Données de Test](#création-de-données-de-test)
7. [Debugging et Logs](#debugging-et-logs)
8. [Tests Avancés](#tests-avancés)

---

## Scripts de Test Disponibles

### Liste des Scripts

| Script | Fichier | Description |
|--------|---------|-------------|
| **Device Simulator** | `test-device-simulator.js` | Simule un appareil IoT complet |
| **Deploy Test** | `test-deploy-config.mjs` | Teste l'API de déploiement |
| **MQTT Connection** | `test-mqtt-connection.mjs` | Vérifie la connectivité MQTT |

### Prérequis

```bash
# Installer dépendances
npm install mqtt node-fetch

# Variables d'environnement
MQTT_BROKER_URL=mqtt://localhost:1883
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Simulateur d'Appareil Complet

### Fichier : `test-device-simulator.js`

Ce script simule un appareil IoT réel capable de :
- Se connecter au broker MQTT
- Envoyer de la télémétrie périodique
- Recevoir des configurations
- Télécharger des fichiers .bin
- Appliquer les configurations
- Envoyer des réponses de statut

### Utilisation de Base

```bash
# Lancer le simulateur
node test-device-simulator.js
```

### Configuration

Modifier les constantes au début du fichier :

```javascript
// Identifiant de l'appareil (doit exister en BDD)
const DEVICE_SERIAL_NUMBER = 'test'

// URL du broker MQTT
const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'

// Fréquence télémétrie (ms)
const TELEMETRY_INTERVAL = 10000 // 10 secondes
```

### Output du Simulateur

```
🚀 Connecting to MQTT broker at mqtt://localhost:1883...
✅ Connected successfully as test
📡 Client ID: device-test-1705322400000
🎧 Subscribed to topics:
   - v1/devices/test/config

📡 Publishing telemetry...
   Temperature: 23.5°C
   Humidity: 65.2%
   Battery: 87%

📩 Configuration reçue:
   Deployment ID: 550e8400-e29b-41d4-a716-446655440000
   Version: 1.0.0
   File URL: https://xxx.supabase.co/storage/...
   File size: 524288 bytes
   Hash: a3f5b9c2d1e4f6a7b8c9d0e1f2a3b4c5

🔄 Downloading configuration file...
⏳ Progress: 25%
⏳ Progress: 50%
⏳ Progress: 75%
⏳ Progress: 100%
✅ File downloaded (524288 bytes)

🔐 Verifying file hash...
✅ Hash verified successfully

📤 Sending 'acknowledged' status to broker...
✅ Acknowledgment sent

⏳ Applying configuration (simulating 5 second delay)...
✅ Configuration applied successfully

📤 Sending 'applied' status to broker...
✅ Applied status sent
```

### Code Source Commenté

```javascript
import mqtt from 'mqtt'
import fetch from 'node-fetch'

// CONFIGURATION
const DEVICE_SERIAL_NUMBER = 'test'
const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
const TELEMETRY_INTERVAL = 10000

// Connexion MQTT
console.log(`🚀 Connecting to MQTT broker at ${MQTT_BROKER_URL}...`)

const client = mqtt.connect(MQTT_BROKER_URL, {
  clientId: `device-${DEVICE_SERIAL_NUMBER}-${Date.now()}`,
  clean: true,
  connectTimeout: 4000,
  username: DEVICE_SERIAL_NUMBER,
  password: ''
})

// Event: Connecté
client.on('connect', () => {
  console.log(`✅ Connected successfully as ${DEVICE_SERIAL_NUMBER}`)
  console.log(`📡 Client ID: ${client.options.clientId}`)

  // S'abonner au topic de configuration
  const configTopic = `v1/devices/${DEVICE_SERIAL_NUMBER}/config`
  client.subscribe(configTopic, { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Subscribe error:', err)
    } else {
      console.log('🎧 Subscribed to topics:')
      console.log(`   - ${configTopic}`)
    }
  })

  // Publier message de connexion
  publishConnect()

  // Démarrer envoi télémétrie
  setInterval(publishTelemetry, TELEMETRY_INTERVAL)
})

// Event: Message reçu
client.on('message', async (topic, message) => {
  console.log(`\n📩 Message received on topic: ${topic}`)

  try {
    const payload = JSON.parse(message.toString())

    if (topic.endsWith('/config')) {
      await handleConfigMessage(payload)
    }
  } catch (error) {
    console.error('❌ Error processing message:', error.message)
  }
})

// Event: Erreur
client.on('error', (error) => {
  console.error('❌ MQTT Error:', error.message)
})

// Publier message de connexion
function publishConnect() {
  const connectTopic = `v1/devices/${DEVICE_SERIAL_NUMBER}/connect`
  const payload = {
    serial_number: DEVICE_SERIAL_NUMBER,
    firmware_version: '1.0.0',
    timestamp: new Date().toISOString()
  }

  client.publish(connectTopic, JSON.stringify(payload), { qos: 0 })
  console.log('\n📤 Published connection message')
}

// Publier télémétrie
function publishTelemetry() {
  const telemetryTopic = `v1/devices/${DEVICE_SERIAL_NUMBER}/telemetry`

  // Données simulées avec variation aléatoire
  const payload = {
    temperature: (20 + Math.random() * 10).toFixed(1),
    humidity: (50 + Math.random() * 30).toFixed(1),
    battery_level: Math.floor(80 + Math.random() * 20),
    rssi: Math.floor(-70 + Math.random() * 20),
    uptime: Math.floor(Date.now() / 1000),
    timestamp: new Date().toISOString()
  }

  client.publish(telemetryTopic, JSON.stringify(payload), { qos: 0 })

  console.log('\n📡 Publishing telemetry...')
  console.log(`   Temperature: ${payload.temperature}°C`)
  console.log(`   Humidity: ${payload.humidity}%`)
  console.log(`   Battery: ${payload.battery_level}%`)
}

// Gérer message de configuration
async function handleConfigMessage(payload) {
  const {
    deployment_id,
    config_version_id,
    version,
    file_url,
    file_hash,
    file_size,
    metadata
  } = payload

  console.log('📩 Configuration reçue:')
  console.log(`   Deployment ID: ${deployment_id}`)
  console.log(`   Version: ${version}`)
  console.log(`   File URL: ${file_url.substring(0, 60)}...`)
  console.log(`   File size: ${file_size} bytes`)
  console.log(`   Hash: ${file_hash}`)

  try {
    // 1. Télécharger le fichier
    console.log('\n🔄 Downloading configuration file...')
    const fileBuffer = await downloadFile(file_url)
    console.log(`✅ File downloaded (${fileBuffer.length} bytes)`)

    // 2. Vérifier le hash (simulé)
    console.log('\n🔐 Verifying file hash...')
    await sleep(1000) // Simule vérification
    console.log('✅ Hash verified successfully')

    // 3. Envoyer "acknowledged"
    console.log('\n📤 Sending \'acknowledged\' status to broker...')
    sendConfigResponse(deployment_id, 'acknowledged')
    console.log('✅ Acknowledgment sent')

    // 4. Appliquer la configuration (simulé)
    console.log('\n⏳ Applying configuration (simulating 5 second delay)...')
    await sleep(5000)
    console.log('✅ Configuration applied successfully')

    // 5. Envoyer "applied"
    console.log('\n📤 Sending \'applied\' status to broker...')
    sendConfigResponse(deployment_id, 'applied', {
      download_time_ms: 2000,
      apply_time_ms: 5000,
      previous_version: '0.9.0',
      new_version: version
    })
    console.log('✅ Applied status sent')

  } catch (error) {
    console.error('\n❌ Error processing config:', error.message)

    // Envoyer "failed"
    sendConfigResponse(deployment_id, 'failed', null, error.message)
  }
}

// Télécharger fichier
async function downloadFile(url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }

  const buffer = await response.buffer()
  return buffer
}

// Envoyer réponse de configuration
function sendConfigResponse(deployment_id, status, details = null, error = null) {
  const responseTopic = `v1/devices/${DEVICE_SERIAL_NUMBER}/config/response`

  const payload = {
    deployment_id,
    status
  }

  if (status === 'applied' && details) {
    payload.applied_at = new Date().toISOString()
    payload.details = details
  }

  if (status === 'failed' && error) {
    payload.error = error
  }

  client.publish(responseTopic, JSON.stringify(payload), { qos: 1 })
}

// Utilitaire sleep
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
```

---

## Test de Déploiement

### Fichier : `test-deploy-config.mjs`

Teste l'API de déploiement en créant un déploiement programmatiquement.

### Utilisation

```bash
node test-deploy-config.mjs
```

### Code Source

```javascript
import fetch from 'node-fetch'

const API_URL = 'http://localhost:3000/api/config/deploy'

// Configuration du test
const testPayload = {
  manufacturer_id: '00000000-0000-0000-0000-000000000001', // UUID fabricant
  config_version_id: '00000000-0000-0000-0000-000000000002', // UUID version config
  device_ids: [
    '00000000-0000-0000-0000-000000000003' // UUID appareil "test"
  ]
}

console.log('🚀 Testing deployment API...')
console.log('Payload:', JSON.stringify(testPayload, null, 2))

try {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': 'your-auth-cookie-here' // Remplacer par vrai cookie
    },
    body: JSON.stringify(testPayload)
  })

  const result = await response.json()

  if (response.ok) {
    console.log('✅ Deployment successful!')
    console.log('Result:', JSON.stringify(result, null, 2))
  } else {
    console.error('❌ Deployment failed!')
    console.error('Error:', result)
  }
} catch (error) {
  console.error('❌ Request error:', error.message)
}
```

### Récupérer les UUIDs

```sql
-- Trouver manufacturer_id
SELECT id, name FROM manufacturers;

-- Trouver config_version_id
SELECT id, version, manufacturer_id FROM device_config_versions;

-- Trouver device_id
SELECT id, serial_number FROM devices WHERE serial_number = 'test';
```

---

## Test de Connexion MQTT

### Fichier : `test-mqtt-connection.mjs`

Vérifie que le broker MQTT répond correctement.

### Utilisation

```bash
node test-mqtt-connection.mjs
```

### Code Source

```javascript
import mqtt from 'mqtt'

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
const TEST_TOPIC = 'v1/test/ping'

console.log(`🚀 Testing MQTT connection to ${MQTT_BROKER_URL}...`)

const client = mqtt.connect(MQTT_BROKER_URL, {
  clientId: `test-client-${Date.now()}`,
  clean: true,
  connectTimeout: 4000
})

client.on('connect', () => {
  console.log('✅ Connected to MQTT broker')

  // S'abonner
  client.subscribe(TEST_TOPIC, { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Subscribe error:', err)
      process.exit(1)
    }

    console.log(`✅ Subscribed to ${TEST_TOPIC}`)

    // Publier message de test
    console.log('📤 Publishing test message...')
    client.publish(TEST_TOPIC, JSON.stringify({ test: true, timestamp: Date.now() }), { qos: 1 })
  })
})

client.on('message', (topic, message) => {
  console.log(`✅ Message received on ${topic}:`)
  console.log(message.toString())

  console.log('\n✅ MQTT broker is working correctly!')
  client.end()
  process.exit(0)
})

client.on('error', (error) => {
  console.error('❌ MQTT Error:', error.message)
  process.exit(1)
})

// Timeout de 10 secondes
setTimeout(() => {
  console.error('❌ Test timeout (10s)')
  client.end()
  process.exit(1)
}, 10000)
```

---

## Scénarios de Test

### Scénario 1 : Déploiement Réussi

**Étapes** :

1. Démarrer le broker MQTT :
   ```bash
   node mqtt-broker/broker.js
   ```

2. Démarrer Next.js :
   ```bash
   npm run dev
   ```

3. Lancer le simulateur :
   ```bash
   node test-device-simulator.js
   ```

4. Depuis l'UI, déployer une configuration vers l'appareil "test"

**Résultat Attendu** :
```
[Simulateur]
📩 Configuration reçue
🔄 Downloading configuration file...
✅ File downloaded
📤 Sending 'acknowledged' status
⏳ Applying configuration
📤 Sending 'applied' status

[UI]
Statut: Applied ✅
```

### Scénario 2 : Erreur de Téléchargement

**Simulation** :

Modifier le simulateur pour simuler erreur :

```javascript
async function downloadFile(url) {
  // Simuler erreur réseau
  throw new Error('Network timeout')
}
```

**Résultat Attendu** :
```
[Simulateur]
❌ Error processing config: Network timeout
📤 Sending 'failed' status

[UI]
Statut: Failed ❌
Message d'erreur: Network timeout
```

### Scénario 3 : Hash Mismatch

**Simulation** :

```javascript
async function handleConfigMessage(payload) {
  // ...téléchargement...

  // Simuler hash incorrect
  console.log('❌ Hash mismatch!')
  sendConfigResponse(deployment_id, 'failed', null, 'Hash verification failed')
}
```

**Résultat Attendu** :
```
[UI]
Statut: Failed ❌
Message d'erreur: Hash verification failed
```

### Scénario 4 : Appareil Offline

**Simulation** :

1. Arrêter le simulateur (Ctrl+C)
2. Déployer configuration depuis l'UI

**Résultat Attendu** :
```
[UI]
Statut: Sent 📤
(reste en "Sent" car appareil ne répond pas)

[Option]
Utiliser bouton "Retry" plus tard quand appareil se reconnecte
```

### Scénario 5 : Retry Déploiement

**Étapes** :

1. Créer déploiement vers appareil offline (statut = sent)
2. Redémarrer le simulateur
3. Cliquer bouton "Retry" dans l'UI

**Résultat Attendu** :
```
[API]
Retry deployment 550e8400-...
Calling send-mqtt...

[Simulateur]
📩 Configuration reçue
✅ Configuration applied

[UI]
Statut: Applied ✅
```

---

## Création de Données de Test

### Script SQL pour Données de Test

```sql
-- Créer fabricant de test
INSERT INTO manufacturers (id, name, description)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Test Manufacturer',
  'Fabricant pour tests'
);

-- Créer appareil de test
INSERT INTO devices (id, serial_number, manufacturer_id, model, status)
VALUES (
  '00000000-0000-0000-0000-000000000003',
  'test',
  '00000000-0000-0000-0000-000000000001',
  'Test Device v1',
  'active'
);

-- Créer version de config de test
INSERT INTO device_config_versions (
  id,
  manufacturer_id,
  version,
  file_name,
  file_path,
  file_size,
  file_hash,
  config_metadata
)
VALUES (
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  '1.0.0',
  'test-firmware.bin',
  '00000000-0000-0000-0000-000000000001/1.0.0/test-firmware.bin',
  524288,
  'a3f5b9c2d1e4f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1',
  '{"description": "Test firmware v1.0.0"}'::jsonb
);
```

### Script pour Upload Fichier Test

```bash
#!/bin/bash

# Créer fichier .bin de test (512 KB de données aléatoires)
dd if=/dev/urandom of=test-firmware.bin bs=1024 count=512

# Calculer hash
shasum -a 256 test-firmware.bin

# Upload via UI ou API
curl -X POST http://localhost:3000/api/config/upload \
  -H "Content-Type: multipart/form-data" \
  -F "file=@test-firmware.bin" \
  -F "manufacturer_id=00000000-0000-0000-0000-000000000001" \
  -F "version=1.0.0" \
  -F "metadata={\"description\":\"Test firmware\"}"
```

---

## Debugging et Logs

### Activer Logs Détaillés

**Broker MQTT** (`mqtt-broker/broker.js`) :

```javascript
// Déjà activé avec emojis
console.log('📥 Message reçu:', topic)
console.log('📤 Message publié:', topic)
console.log('✅ Statut mis à jour:', deployment_id)
```

**Simulateur** (`test-device-simulator.js`) :

```javascript
// Ajouter logs supplémentaires
console.log('[DEBUG] Payload:', JSON.stringify(payload, null, 2))
console.log('[DEBUG] File buffer length:', buffer.length)
```

**API Routes** :

```typescript
// Dans /api/config/send-mqtt/route.ts
console.log('[send-mqtt] Processing deployment', deployment_id)
console.log('[send-mqtt] Device found:', device.serial_number)
console.log('[send-mqtt] Signed URL generated')
console.log('[send-mqtt] MQTT published successfully')
```

### Logs en Temps Réel

```bash
# Terminal 1: Broker
node mqtt-broker/broker.js | tee broker.log

# Terminal 2: Next.js
npm run dev | tee nextjs.log

# Terminal 3: Simulateur
node test-device-simulator.js | tee simulator.log

# Terminal 4: Monitoring
tail -f broker.log nextjs.log simulator.log
```

### Filtrer Logs par Appareil

```bash
# Broker: uniquement appareil "test"
node mqtt-broker/broker.js | grep "test"

# Simulateur: uniquement erreurs
node test-device-simulator.js 2>&1 | grep "❌"
```

---

## Tests Avancés

### Test de Charge (Multiple Devices)

```javascript
// test-multiple-devices.js
import mqtt from 'mqtt'

const NUM_DEVICES = 10

for (let i = 0; i < NUM_DEVICES; i++) {
  const serial = `test-${i.toString().padStart(3, '0')}`

  const client = mqtt.connect('mqtt://localhost:1883', {
    clientId: `device-${serial}-${Date.now()}`,
    username: serial,
    password: ''
  })

  client.on('connect', () => {
    console.log(`✅ Device ${serial} connected`)

    // Publier télémétrie toutes les 5 secondes
    setInterval(() => {
      const topic = `v1/devices/${serial}/telemetry`
      const payload = {
        temperature: (20 + Math.random() * 10).toFixed(1),
        timestamp: new Date().toISOString()
      }

      client.publish(topic, JSON.stringify(payload))
      console.log(`📡 ${serial}: telemetry sent`)
    }, 5000)
  })
}

console.log(`🚀 Starting ${NUM_DEVICES} simulated devices...`)
```

**Utilisation** :

```bash
node test-multiple-devices.js
```

### Test de Reconnexion

```javascript
// test-reconnection.js
import mqtt from 'mqtt'

const client = mqtt.connect('mqtt://localhost:1883', {
  clientId: 'test-reconnection',
  clean: true,
  reconnectPeriod: 1000, // Retry toutes les 1 seconde
  connectTimeout: 4000
})

client.on('connect', () => {
  console.log('✅ Connected')
})

client.on('reconnect', () => {
  console.log('🔄 Reconnecting...')
})

client.on('offline', () => {
  console.log('⚠️  Offline')
})

client.on('error', (error) => {
  console.error('❌ Error:', error.message)
})

// Simuler déconnexion après 5 secondes
setTimeout(() => {
  console.log('🔌 Simulating disconnect...')
  client.end(true) // Force disconnect
}, 5000)
```

### Test de Performance Download

```javascript
// test-download-performance.js
import fetch from 'node-fetch'

async function testDownloadSpeed(url) {
  console.log('🔄 Testing download speed...')

  const startTime = Date.now()
  const response = await fetch(url)
  const buffer = await response.buffer()
  const endTime = Date.now()

  const durationMs = endTime - startTime
  const sizeKB = buffer.length / 1024
  const speedKBps = sizeKB / (durationMs / 1000)

  console.log(`✅ Download completed:`)
  console.log(`   Size: ${sizeKB.toFixed(2)} KB`)
  console.log(`   Duration: ${durationMs} ms`)
  console.log(`   Speed: ${speedKBps.toFixed(2)} KB/s`)
}

// Utilisation avec signed URL
const testUrl = 'https://xxx.supabase.co/storage/...'
testDownloadSpeed(testUrl)
```

### Test d'Intégrité Hash

```javascript
// test-hash-verification.js
import crypto from 'crypto'
import fetch from 'node-fetch'

async function verifyFileHash(url, expectedHash) {
  console.log('🔐 Verifying file integrity...')

  const response = await fetch(url)
  const buffer = await response.buffer()

  const hash = crypto.createHash('sha256')
  hash.update(buffer)
  const calculatedHash = hash.digest('hex')

  console.log(`Expected:   ${expectedHash}`)
  console.log(`Calculated: ${calculatedHash}`)

  if (calculatedHash === expectedHash) {
    console.log('✅ Hash verified successfully')
    return true
  } else {
    console.log('❌ Hash mismatch!')
    return false
  }
}

// Utilisation
const url = 'https://xxx.supabase.co/storage/...'
const hash = 'a3f5b9c2d1e4f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1'
verifyFileHash(url, hash)
```

---

## Checklist de Test

### Tests Manuels

- [ ] Broker MQTT démarre sans erreur
- [ ] Next.js démarre sans erreur
- [ ] Simulateur se connecte au broker
- [ ] Télémétrie est publiée toutes les 10 secondes
- [ ] Création déploiement via UI fonctionne
- [ ] Configuration reçue par simulateur
- [ ] Fichier .bin téléchargé avec succès
- [ ] Statut "acknowledged" envoyé
- [ ] Statut "applied" envoyé après délai
- [ ] Database mise à jour avec statut "applied"
- [ ] `devices.current_config_version_id` mis à jour
- [ ] Download config via UI fonctionne
- [ ] Retry déploiement échoué fonctionne

### Tests Automatisés (à implémenter)

- [ ] Test unitaire API `/api/config/deploy`
- [ ] Test unitaire API `/api/config/send-mqtt`
- [ ] Test e2e workflow complet
- [ ] Test charge 100 appareils simultanés
- [ ] Test reconnexion automatique MQTT
- [ ] Test expiration signed URL
- [ ] Test validation hash SHA-256
- [ ] Test rollback configuration

---

## Troubleshooting

### Problème : Simulateur ne se connecte pas

**Symptômes** :
```
🚀 Connecting to MQTT broker...
❌ MQTT Error: connect ECONNREFUSED
```

**Solutions** :
1. Vérifier que le broker est démarré : `node mqtt-broker/broker.js`
2. Vérifier le port : `lsof -i :1883`
3. Vérifier MQTT_BROKER_URL : `echo $MQTT_BROKER_URL`

### Problème : Pas de configuration reçue

**Symptômes** :
```
[Simulateur]
📡 Publishing telemetry...
(aucun message de config)
```

**Solutions** :
1. Vérifier serial_number correspond en BDD :
   ```sql
   SELECT * FROM devices WHERE serial_number = 'test';
   ```
2. Vérifier déploiement créé :
   ```sql
   SELECT * FROM device_config_deployments ORDER BY created_at DESC LIMIT 1;
   ```
3. Vérifier logs broker : topic publié ?
4. Vérifier simulateur abonné au bon topic

### Problème : Hash mismatch

**Symptômes** :
```
❌ Hash mismatch!
Expected: a3f5b9c2...
Calculated: b4g6c0d3...
```

**Solutions** :
1. Recalculer hash fichier :
   ```bash
   shasum -a 256 firmware.bin
   ```
2. Mettre à jour en BDD :
   ```sql
   UPDATE device_config_versions
   SET file_hash = 'nouveau-hash'
   WHERE id = 'uuid';
   ```

### Problème : Signed URL expirée

**Symptômes** :
```
❌ HTTP 403: Forbidden
```

**Solutions** :
1. Signed URLs expirent après 1 heure
2. Créer nouveau déploiement ou retry
3. Augmenter durée validité :
   ```typescript
   .createSignedUrl(file_path, 7200) // 2 heures
   ```

---

## Commandes Rapides

```bash
# Tout démarrer
npm run dev &
node mqtt-broker/broker.js &
node test-device-simulator.js

# Arrêter tout
pkill -f "next dev"
pkill -f "mqtt-broker"
pkill -f "test-device-simulator"

# Logs en direct
tail -f /tmp/broker.log

# Test rapide MQTT
node test-mqtt-connection.mjs

# Test déploiement
node test-deploy-config.mjs
```

---

## Ressources

- [README-ARCHITECTURE.md](./README-ARCHITECTURE.md) - Architecture complète
- [README-DATABASE.md](./README-DATABASE.md) - Schéma BDD
- [README-FEATURES.md](./README-FEATURES.md) - Fonctionnalités implémentées
- [README-MQTT-DEVICES.md](./README-MQTT-DEVICES.md) - Intégration appareils réels

---

## Contact et Support

Pour toute question sur les tests, consultez les logs détaillés ou créez un appareil de test supplémentaire en BDD avec un serial number unique.
