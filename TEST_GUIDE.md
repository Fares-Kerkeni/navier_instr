# Guide de Test - Système de Configuration d'Appareils

## Vue d'ensemble du système

Votre système de configuration fonctionne avec **MQTT** pour livrer les fichiers de configuration (.bin) aux appareils. Voici comment ça marche:

```
[Interface Web] → [Base de données] → [MQTT Broker] → [Appareil TEST]
                                            ↓
                                    [Téléchargement .bin]
                                            ↓
                                    [Réponse de l'appareil]
```

## Architecture MQTT

### Topics utilisés:
- **Configuration envoyée**: `v1/devices/TEST/config` (serveur → appareil)
- **Réponse de l'appareil**: `v1/devices/TEST/config/response` (appareil → serveur)

### Flow complet:

1. **Vous uploadez** un fichier .bin via l'interface
2. **Vous déployez** la config vers l'appareil TEST
3. **Le serveur** crée une URL signée (valide 1h) et publie sur MQTT
4. **L'appareil** reçoit le message, télécharge le fichier
5. **L'appareil** répond avec le statut (acknowledged → applied)
6. **Le serveur** met à jour le statut dans la base de données

## Prérequis

### 1. Vérifier que l'appareil TEST existe

```sql
-- Dans Supabase SQL Editor
SELECT id, serial_number, model, name, current_config_version_id
FROM devices
WHERE serial_number = 'TEST';
```

Si l'appareil n'existe pas, créez-le:

```sql
INSERT INTO devices (serial_number, model, name, manufacturer_id)
VALUES (
  'TEST',
  'NOM_DU_MODELE',  -- Remplacez par le modèle de votre choix
  'Appareil de test',
  'VOTRE_MANUFACTURER_ID'  -- Votre ID fabricant
);
```

### 2. Installer les dépendances pour le simulateur

```bash
npm install mqtt
```

### 3. Vérifier que le broker MQTT tourne

```bash
# Vérifier si le processus MQTT est actif
lsof -i :1883

# OU démarrer votre serveur Next.js qui inclut le broker
npm run dev
```

## Test Complet - Étape par Étape

### Étape 1: Démarrer le simulateur d'appareil

Dans un terminal séparé:

```bash
node test-device-simulator.js
```

Vous devriez voir:
```
🚀 Démarrage du simulateur d'appareil...
📱 Numéro de série: TEST
🔌 Broker MQTT: mqtt://localhost:1883
✅ Connecté au broker MQTT
✅ Abonné au topic: v1/devices/TEST/config
⏳ En attente de configurations...
```

### Étape 2: Créer un fichier de test .bin

```bash
# Créer un fichier de test simple
echo "Configuration de test v1.0" > test-config.bin
```

### Étape 3: Uploader la configuration via l'interface

1. Allez sur: `http://localhost:3000/dashboard/manufacturer/configurations`
2. Cliquez sur le modèle de votre appareil TEST
3. Cliquez sur "Upload nouvelle version"
4. Remplissez:
   - **Version**: `1.0`
   - **Nom**: `Test Configuration`
   - **Description**: `Configuration de test pour appareil TEST`
   - **Stable**: Cochez si vous voulez
5. Uploadez le fichier `test-config.bin`
6. Cliquez sur "Upload"

### Étape 4: Vérifier la configuration uploadée

1. Restez sur la page des configurations
2. Vous devriez voir votre nouvelle version dans la liste
3. Notez la version et le statut

### Étape 5: Déployer la configuration

**Option A - Via la page "Vue des appareils":**
1. Allez sur: `http://localhost:3000/dashboard/manufacturer/devices/configs`
2. Trouvez votre appareil TEST dans la liste
3. Vous devriez voir "Aucune" sous "Configuration actuelle"

**Option B - Via l'assistant de déploiement:**
1. Allez sur: `http://localhost:3000/dashboard/manufacturer/configurations/assign`
2. **Étape 1**: Sélectionnez le modèle de votre appareil TEST
3. **Étape 2**: Sélectionnez la version que vous venez d'uploader (v1.0)
4. **Étape 3**:
   - Cochez l'appareil TEST dans la liste
   - Cliquez sur "Déployer la configuration"

### Étape 6: Observer le processus

**Dans le terminal du simulateur**, vous devriez voir:

```
📩 Nouvelle configuration reçue!
📦 Détails de la configuration:
   - ID déploiement: xxx-xxx-xxx
   - Version: 1.0
   - Taille du fichier: X.XX KB
   - Hash: xxx...
   - URL: http://...

📤 Réponse envoyée: acknowledged - Configuration reçue, téléchargement en cours...
⬇️  Téléchargement du fichier de configuration...
✅ Fichier téléchargé: /path/to/downloaded-configs/config_v1.0_xxx.bin
📊 Taille téléchargée: X.XX KB
⚙️  Application de la configuration...
📤 Réponse envoyée: applied - Configuration v1.0 appliquée avec succès
✅ Configuration appliquée avec succès!
```

### Étape 7: Vérifier le statut du déploiement

1. Allez sur: `http://localhost:3000/dashboard/manufacturer/deployments`
2. Vous devriez voir votre déploiement avec le statut "Applied" (vert)
3. Les détails montrent:
   - Appareil: TEST
   - Version déployée: 1.0
   - Statut: Applied
   - Date et heure

### Étape 8: Vérifier que la configuration est assignée

1. Retournez sur: `http://localhost:3000/dashboard/manufacturer/devices/configs`
2. Trouvez l'appareil TEST
3. Maintenant, sous "Configuration actuelle", vous devriez voir:
   - ✓ v1.0 (Test Configuration) [Stable si coché]
   - Bouton de téléchargement disponible

## Fichiers téléchargés

Le simulateur sauvegarde les fichiers .bin reçus dans:
```
/Users/fareskerkeni/Desktop/claude_code/downloaded-configs/
```

Vous pouvez vérifier que le fichier a bien été téléchargé:
```bash
ls -lh downloaded-configs/
cat downloaded-configs/config_v1.0_*.bin
```

## Troubleshooting

### Le simulateur ne se connecte pas au MQTT

```bash
# Vérifier que le broker MQTT est actif
lsof -i :1883

# Si rien, démarrer votre app Next.js
npm run dev
```

### L'appareil ne reçoit pas la configuration

1. Vérifiez les logs du serveur MQTT dans votre console Next.js
2. Vérifiez que le numéro de série est exactement "TEST" (sensible à la casse)
3. Vérifiez que le simulateur est bien connecté

### Le téléchargement échoue (404)

- L'URL signée expire après 1 heure
- Vérifiez que votre configuration Supabase Storage est correcte
- Vérifiez que le fichier .bin a bien été uploadé dans Supabase Storage

### Le statut reste "pending" ou "acknowledged"

- Vérifiez que le simulateur envoie bien la réponse "applied"
- Vérifiez les logs du handler MQTT côté serveur
- Vérifiez que le `deployment_id` dans la réponse correspond

## Logs utiles

### Voir les logs MQTT côté serveur

Consultez la console où tourne `npm run dev`, recherchez:
```
[MQTT] Device TEST acknowledged deployment
[MQTT] Device TEST applied configuration
```

### Voir les logs dans la base de données

```sql
-- Voir tous les déploiements pour l'appareil TEST
SELECT
  dd.id,
  dd.status,
  dd.deployed_at,
  dd.acknowledged_at,
  dd.applied_at,
  dd.error_message,
  dcv.version,
  dcv.version_name
FROM device_deployments dd
JOIN device_config_versions dcv ON dd.config_version_id = dcv.id
JOIN devices d ON dd.device_id = d.id
WHERE d.serial_number = 'TEST'
ORDER BY dd.deployed_at DESC;
```

## Test de bout en bout automatique

Pour tester rapidement:

```bash
# Terminal 1: Démarrer le simulateur
node test-device-simulator.js

# Terminal 2: Créer et déployer (exemple avec curl si vous avez une API)
# OU utilisez simplement l'interface web comme décrit ci-dessus
```

## Structure du message MQTT

Le message JSON envoyé à l'appareil:

```json
{
  "deployment_id": "uuid-here",
  "config_version_id": "uuid-here",
  "version": "1.0",
  "file_url": "https://xxx.supabase.co/storage/v1/object/sign/configs/xxx.bin?token=xxx",
  "file_hash": "sha256-hash",
  "file_size": 1234,
  "metadata": {
    "version_name": "Test Configuration",
    "is_stable": true
  }
}
```

La réponse de l'appareil:

```json
{
  "deployment_id": "uuid-here",
  "device_serial": "TEST",
  "status": "applied",
  "message": "Configuration v1.0 appliquée avec succès",
  "timestamp": "2025-11-19T10:30:00Z",
  "metadata": {
    "applied_at": "2025-11-19T10:30:00Z",
    "file_size": 1234
  }
}
```

## Personnalisation du simulateur

Modifiez les constantes dans `test-device-simulator.js`:

```javascript
const DEVICE_SERIAL_NUMBER = 'AUTRE_APPAREIL'  // Changez le numéro de série
const MQTT_BROKER_URL = 'mqtt://192.168.1.100:1883'  // Changez l'adresse du broker
```

## Prochaines étapes

Une fois que le test fonctionne avec le simulateur:

1. Implémentez le même client MQTT dans votre vrai appareil IoT
2. Ajoutez la logique pour appliquer vraiment la configuration .bin
3. Gérez les erreurs et les retry
4. Ajoutez des métriques et du monitoring

Bon test! 🚀
