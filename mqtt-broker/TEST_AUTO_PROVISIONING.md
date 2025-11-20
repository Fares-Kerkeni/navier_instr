# Test de l'Auto-Provisioning

Ce guide vous explique comment tester le système d'auto-provisioning avec un appareil de test.

## 🎯 Objectif

Vérifier que le broker MQTT peut **créer automatiquement** un nouvel appareil dans la base de données quand il se connecte pour la première fois.

## 📋 Prérequis

1. ✅ Le serveur Next.js et le broker MQTT sont démarrés (`npm run dev`)
2. ✅ Le fichier `mqtt-broker/.env` contient vos credentials Supabase
3. ✅ La bibliothèque `paho-mqtt` est installée (`pip3 install paho-mqtt`)

## 🧪 Test avec l'Appareil "test"

### Étape 1 : Vérifier que l'appareil n'existe pas

Avant de commencer, vérifiez dans CloudCode ou dans Supabase que l'appareil avec le serial number **"test"** n'existe PAS dans la table `devices`.

Si il existe, supprimez-le :

```sql
-- Dans Supabase SQL Editor
DELETE FROM devices WHERE serial_number = 'test';
```

### Étape 2 : Démarrer le broker MQTT

Dans un terminal :

```bash
cd /Users/fareskerkeni/Desktop/claude_code
npm run dev
```

Vous devriez voir :

```
🚀 DÉMARRAGE DU BROKER MQTT LEGEND'AIR
🌐 Host: 0.0.0.0
🔌 Port: 1883
📊 Supabase: Connecté
✅ Broker MQTT démarré
📡 En écoute sur les topics MQTT...
```

### Étape 3 : Lancer l'appareil de test

Dans un **NOUVEAU terminal** :

```bash
cd /Users/fareskerkeni/Desktop/claude_code/mqtt-broker
python3 test_device.py
```

### Étape 4 : Observer les logs

#### Dans le terminal du script de test

Vous devriez voir :

```
============================================================
🧪 TEST APPAREIL LEGEND'AIR - AUTO-PROVISIONING
============================================================
📱 Appareil: test
🌐 Broker: localhost:1883
============================================================

⏳ Tentative de connexion au broker MQTT...
✅ Connecté au broker MQTT
📡 Abonné à v1/devices/test/connect/ack

============================================================
📤 ENVOI DE LA CONNEXION
============================================================
Topic: v1/devices/test/connect
Payload: {
  "model": "Legend'AIR V1.0",
  "firmware_version": "1.0.0-test"
}
============================================================

============================================================
📥 MESSAGE REÇU
============================================================
Topic: v1/devices/test/connect/ack
Payload: {
  "status": "connected",
  "device_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}

🎉 APPAREIL AUTHENTIFIÉ !
   Device ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   Serial: test

✅ L'appareil devrait maintenant être visible dans CloudCode !
============================================================
```

#### Dans le terminal du broker MQTT

Vous devriez voir :

```
============================================================
📨 Message MQTT reçu
   Topic: v1/devices/test/connect
   Appareil: test
   Action: connect
============================================================
⚠️  Appareil test inconnu - Provisionnement automatique...
📝 Création automatique de l'appareil test...
✅ Appareil test créé avec ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
✅ Appareil test provisionné et authentifié
🟢 Appareil test connecté
```

### Étape 5 : Vérifier dans CloudCode

1. Ouvrez votre navigateur : `http://localhost:3000`
2. Connectez-vous à CloudCode
3. Allez dans **Appareils** → **Liste des appareils**
4. Recherchez l'appareil **"test"**

Vous devriez voir :

| Nom | Numéro de série | Modèle | Firmware | Laboratoire | Statut |
|-----|-----------------|--------|----------|-------------|--------|
| test | test | Legend'AIR V1.0 | 1.0.0-test | Non assigné | 🟢 Online |

### Étape 6 : Observer les données de télémétrie

Le script de test envoie des données toutes les 10 secondes.

Dans le terminal, vous verrez :

```
============================================================
📤 ENVOI TÉLÉMÉTRIE
============================================================
Topic: v1/devices/test/telemetry
Timestamp: 2025-01-14 15:30:45
🌡️  Température: 22.35°C
💧 Humidité: 47.20%
🌪️  Pression: 1013.80 hPa
💨 Débit: 28.50 L/min
🔋 Batterie: 87.00%
📍 GPS: 48.8566, 2.3522
🌫️  AQI: 45
⚫ Particules: 1200
============================================================
```

Dans CloudCode :
1. Cliquez sur l'appareil **"test"**
2. Allez dans l'onglet **"Télémétrie"**
3. Vous devriez voir les données arriver en temps réel

### Étape 7 : Vérifier dans Supabase

Dans Supabase SQL Editor, exécutez :

```sql
-- Voir l'appareil créé
SELECT
  id,
  serial_number,
  name,
  model,
  firmware_version,
  status,
  laboratory_id,
  additional_info->>'auto_provisioned' as auto_provisioned,
  created_at
FROM devices
WHERE serial_number = 'test';
```

Vous devriez voir :

```
id                                   | xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
serial_number                        | test
name                                 | test
model                                | Legend'AIR V1.0
firmware_version                     | 1.0.0-test
status                               | online
laboratory_id                        | null
auto_provisioned                     | true
created_at                           | 2025-01-14 15:30:45+00
```

### Étape 8 : Voir les événements de lifecycle

```sql
-- Voir les événements de l'appareil
SELECT
  event_type,
  event_data,
  created_at
FROM device_lifecycle_events
WHERE device_id = (SELECT id FROM devices WHERE serial_number = 'test')
ORDER BY created_at DESC;
```

Vous devriez voir :

```
event_type    | event_data                                      | created_at
--------------|-------------------------------------------------|------------------
CONNECTED     | {"protocol": "MQTT", "serial_number": "test"}  | 2025-01-14 15:30:46
PROVISIONED   | {"method": "auto_mqtt", "serial_number": ...}  | 2025-01-14 15:30:45
```

### Étape 9 : Voir les données de télémétrie

```sql
-- Voir les dernières télémétries
SELECT
  ts,
  temperature,
  humidity,
  pressure,
  flow_rate,
  battery_level,
  air_quality_index,
  particle_count
FROM device_telemetry
WHERE device_id = (SELECT id FROM devices WHERE serial_number = 'test')
ORDER BY ts DESC
LIMIT 5;
```

### Étape 10 : Arrêter le test

Dans le terminal du script de test, appuyez sur **Ctrl+C**

Vous verrez :

```
============================================================
⏹️  ARRÊT DU TEST
============================================================
📤 Message de déconnexion envoyé

✅ Test terminé

💡 Vérifiez dans CloudCode:
   1. L'appareil 'test' devrait être dans la liste des appareils
   2. Son statut devrait être 'offline' maintenant
   3. Vous devriez voir les données de télémétrie
   4. Dans 'additional_info', 'auto_provisioned' = true
```

L'appareil devrait maintenant apparaître comme **🔴 Offline** dans CloudCode.

## ✅ Résultat Attendu

Si tout fonctionne correctement :

1. ✅ L'appareil "test" a été **créé automatiquement** dans la base de données
2. ✅ Il a reçu un `device_id` unique
3. ✅ Son champ `additional_info.auto_provisioned` est à `true`
4. ✅ Son `laboratory_id` est `null` (non assigné)
5. ✅ Un événement `PROVISIONED` a été créé
6. ✅ Un événement `CONNECTED` a été créé
7. ✅ Les données de télémétrie ont été enregistrées
8. ✅ L'appareil est visible dans CloudCode
9. ✅ Quand arrêté, un événement `DISCONNECTED` a été créé
10. ✅ Le statut est passé à `offline`

## 🔧 Personnaliser le Test

Vous pouvez modifier les paramètres dans [test_device.py](test_device.py:13-15) :

```python
# Configuration MQTT
MQTT_HOST = "localhost"  # Changez pour l'IP de votre serveur
MQTT_PORT = 1883
DEVICE_SERIAL = "test"   # Changez le nom de l'appareil
```

Par exemple, pour tester avec plusieurs appareils :

```bash
# Terminal 1
cd mqtt-broker
DEVICE_SERIAL="test_1" python3 test_device.py

# Terminal 2
DEVICE_SERIAL="test_2" python3 test_device.py

# Terminal 3
DEVICE_SERIAL="test_3" python3 test_device.py
```

Chaque appareil sera créé automatiquement dans la base de données !

## 🐛 Dépannage

### "Impossible de se connecter au broker MQTT"

**Vérifiez** :
- Le broker est démarré : `ps aux | grep broker.py`
- Le port 1883 est disponible : `netstat -an | grep 1883`
- Pas de firewall bloquant le port 1883

### "Pas de réponse du broker"

**Vérifiez** :
- Les logs du broker pour voir les erreurs
- Le fichier `.env` contient bien vos credentials Supabase
- La connexion à Supabase fonctionne

### L'appareil n'apparaît pas dans CloudCode

**Vérifiez** :
- Vous êtes connecté avec le bon compte
- Vous avez les permissions pour voir les appareils
- Actualisez la page (F5)
- Vérifiez directement dans Supabase SQL Editor

## 📊 Nettoyage

Pour supprimer l'appareil de test après le test :

```sql
-- Supprimer les télémétries
DELETE FROM device_telemetry
WHERE device_id = (SELECT id FROM devices WHERE serial_number = 'test');

-- Supprimer les événements
DELETE FROM device_lifecycle_events
WHERE device_id = (SELECT id FROM devices WHERE serial_number = 'test');

-- Supprimer l'appareil
DELETE FROM devices WHERE serial_number = 'test';
```

Ou via l'interface CloudCode :
1. Allez dans **Appareils**
2. Cliquez sur l'appareil **"test"**
3. Cliquez sur **"Supprimer l'appareil"**

## 🎉 Prochaines Étapes

Maintenant que l'auto-provisioning fonctionne :

1. **Configurer un vrai appareil** en suivant [DEVICE_CONFIGURATION.md](DEVICE_CONFIGURATION.md)
2. **Assigner l'appareil à un laboratoire** dans CloudCode
3. **Commencer à utiliser l'appareil** pour des prélèvements réels
4. **Tester la mise à jour firmware** (à implémenter)
