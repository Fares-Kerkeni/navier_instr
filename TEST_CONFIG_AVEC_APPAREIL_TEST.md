# 🧪 Test du Déploiement de Configuration avec l'Appareil TEST

## Résumé: Vous avez déjà tout! 🎉

Votre code contient déjà:
- ✅ Broker MQTT (Aedes) sur port 1883
- ✅ Système de déploiement de configuration via MQTT
- ✅ API pour uploader et déployer les configs
- ✅ Interface web pour gérer les configurations
- ✅ Base de données avec toutes les tables nécessaires

## 🚀 Test Rapide - 3 Étapes

### Étape 1: Démarrer le système (1 commande)

```bash
cd /Users/fareskerkeni/Desktop/claude_code
npm run dev
```

Cette commande démarre automatiquement:
- Le broker MQTT sur `localhost:1883`
- Le serveur Next.js sur `http://localhost:3000`

Attendez de voir:
```
✓ Ready in X.Xs
○ Compiling / ...
✓ Compiled / in X.Xs
```

### Étape 2: Démarrer le simulateur d'appareil TEST (dans un autre terminal)

```bash
cd /Users/fareskerkeni/Desktop/claude_code
node scripts/test-config-deployment.js TEST
```

Vous devriez voir:
```
============================================================
🎯 Simulateur d'appareil pour test de configuration
============================================================
📱 Numéro de série: TEST
🔌 Broker MQTT: mqtt://localhost:1883
📂 Dossier de téléchargement: /path/to/downloaded-configs
============================================================

✅ Connecté au broker MQTT
✅ Abonné au topic: v1/devices/TEST/config
📡 Statut envoyé: online

⏳ En attente de configurations...
```

### Étape 3: Déployer une configuration via l'interface web

#### 3A. Vérifier que votre appareil TEST existe

Allez sur: http://localhost:3000/dashboard/manufacturer/devices/configs

Si l'appareil TEST n'apparaît pas, créez-le dans Supabase:

```sql
-- Dans Supabase SQL Editor
INSERT INTO devices (serial_number, model, name, manufacturer_id, status)
VALUES (
  'TEST',
  'VOTRE_MODELE',  -- Exemple: 'Legend AIR v2'
  'Appareil de test',
  'VOTRE_MANUFACTURER_ID',  -- Remplacez par votre ID
  'offline'
);
```

Pour trouver votre `manufacturer_id`:
```sql
SELECT m.id, m.name
FROM manufacturers m
JOIN user_manufacturers um ON um.manufacturer_id = m.id
JOIN profiles p ON p.id = um.user_id
WHERE p.email = 'VOTRE_EMAIL';  -- Votre email de connexion
```

#### 3B. Créer un fichier de test .bin

```bash
# Créer un fichier de test simple
echo "Configuration de test v1.0 - $(date)" > test-config-v1.bin
```

#### 3C. Uploader la configuration

1. Allez sur: http://localhost:3000/dashboard/manufacturer/configurations
2. Trouvez votre modèle dans la liste
3. Cliquez sur "Upload nouvelle version"
4. Remplissez le formulaire:
   - **Version**: `1.0`
   - **Nom**: `Configuration de test`
   - **Description**: `Test de déploiement MQTT`
   - **Stable**: Cochez la case
5. Uploadez `test-config-v1.bin`
6. Cliquez "Upload"

#### 3D. Déployer vers l'appareil TEST

**Option 1 - Via l'assistant de déploiement (recommandé):**

1. Allez sur: http://localhost:3000/dashboard/manufacturer/configurations/assign
2. **Étape 1 - Choisir le modèle**: Sélectionnez le modèle de votre appareil TEST
3. **Étape 2 - Choisir la version**: Sélectionnez `v1.0 - Configuration de test`
4. **Étape 3 - Sélectionner les appareils**:
   - Cochez l'appareil TEST dans la liste
   - Cliquez sur "Déployer la configuration"

**Option 2 - Via l'API (pour tester directement):**

```bash
# Récupérer votre device_id et config_version_id depuis Supabase
# Puis:
curl -X POST http://localhost:3000/api/config/deploy \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": "VOTRE_DEVICE_ID",
    "config_version_id": "VOTRE_CONFIG_VERSION_ID"
  }'
```

### Étape 4: Observer le processus

#### Dans le terminal du simulateur (Terminal 2):

Vous devriez voir en temps réel:

```
────────────────────────────────────────────────────────────
📩 NOUVELLE CONFIGURATION REÇUE!
────────────────────────────────────────────────────────────
📦 Détails:
   • ID déploiement: abc-123-def-456
   • Version: 1.0
   • Nom: Configuration de test
   • Taille: 0.04 KB
   • Hash: sha256:abc123...
   • Stable: Oui
   • URL: https://lznwvypndjuadkwgucde.supabase.co/storage...

📤 Envoi de l'accusé de réception...
📨 Réponse envoyée: ACKNOWLEDGED
⬇️  Téléchargement du fichier de configuration...
   Progression: 100.0% (0.04 KB / 0.04 KB)
✅ Fichier téléchargé: config_v1.0_TEST_1732012345678.bin
📊 Taille: 0.04 KB
⚙️  Application de la configuration...
   (Simulation: attente de 2 secondes)
📤 Envoi de la confirmation d'application...
✅ Réponse envoyée: APPLIED
✅ CONFIGURATION APPLIQUÉE AVEC SUCCÈS!
────────────────────────────────────────────────────────────

⏳ En attente de la prochaine configuration...
```

#### Dans le terminal du serveur (Terminal 1):

Recherchez dans les logs Next.js:
```
[MQTT] Device TEST acknowledged deployment abc-123-def-456
[MQTT] Device TEST applied configuration v1.0
```

### Étape 5: Vérifier le résultat

#### 5A. Vérifier le fichier téléchargé

```bash
ls -lh downloaded-configs/
cat downloaded-configs/config_v1.0_TEST_*.bin
```

Vous devriez voir votre fichier de test avec le contenu:
```
Configuration de test v1.0 - [date]
```

#### 5B. Vérifier dans l'interface web

1. **Page Déploiements**: http://localhost:3000/dashboard/manufacturer/deployments
   - Statut: ✅ **Applied** (vert)
   - Appareil: TEST
   - Version: 1.0
   - Date et heure du déploiement

2. **Page Vue des appareils**: http://localhost:3000/dashboard/manufacturer/devices/configs
   - Cherchez l'appareil TEST
   - Configuration actuelle: ✓ **v1.0** (Configuration de test) [Stable]
   - Bouton de téléchargement disponible

#### 5C. Vérifier dans la base de données

```sql
-- Voir le statut du déploiement
SELECT
  dd.id,
  dd.status,
  dd.deployed_at,
  dd.acknowledged_at,
  dd.applied_at,
  dcv.version,
  dcv.version_name,
  d.serial_number
FROM device_deployments dd
JOIN device_config_versions dcv ON dd.config_version_id = dcv.id
JOIN devices d ON dd.device_id = d.id
WHERE d.serial_number = 'TEST'
ORDER BY dd.deployed_at DESC
LIMIT 5;

-- Voir la config actuelle de l'appareil
SELECT
  d.serial_number,
  d.model,
  d.current_config_version_id,
  dcv.version,
  dcv.version_name,
  dcv.is_stable
FROM devices d
LEFT JOIN device_config_versions dcv ON d.current_config_version_id = dcv.id
WHERE d.serial_number = 'TEST';
```

## 🎯 Architecture du Système

```
┌─────────────────────────────────────────────────────────────────┐
│                       INTERFACE WEB (Next.js)                   │
│  http://localhost:3000/dashboard/manufacturer/configurations    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    API Route (POST /api/config/deploy)          │
│  1. Crée le deployment dans device_deployments                  │
│  2. Génère une URL signée Supabase (valide 1h)                  │
│  3. Publie sur MQTT: v1/devices/TEST/config                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  MQTT BROKER (Aedes - port 1883)                │
│  Relaye le message au topic v1/devices/TEST/config              │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│              APPAREIL TEST (scripts/test-config-deployment.js)  │
│  1. Reçoit le message JSON avec deployment_id et file_url       │
│  2. Télécharge le fichier .bin via l'URL signée                 │
│  3. Vérifie l'intégrité (taille, hash)                          │
│  4. Applique la configuration (simulé)                          │
│  5. Répond sur v1/devices/TEST/config/response                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│           MQTT HANDLER (lib/mqtt/config-sender.ts)              │
│  Écoute les réponses et met à jour device_deployments:          │
│  - status: acknowledged → applied                               │
│  - acknowledged_at, applied_at                                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BASE DE DONNÉES (Supabase)                   │
│  devices.current_config_version_id = config_version_id          │
│  device_deployments.status = 'applied'                          │
└─────────────────────────────────────────────────────────────────┘
```

## 📝 Payload MQTT Complet

### Message envoyé à l'appareil (topic: `v1/devices/TEST/config`)

```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "config_version_id": "660e8400-e29b-41d4-a716-446655440000",
  "version": "1.0",
  "file_url": "https://lznwvypndjuadkwgucde.supabase.co/storage/v1/object/sign/device-configs/abc.bin?token=xxx&exp=1732016000",
  "file_hash": "sha256:a3b2c1d4e5f6...",
  "file_size": 2048,
  "metadata": {
    "version_name": "Configuration de test",
    "description": "Test de déploiement MQTT",
    "is_stable": true,
    "model_name": "Legend AIR v2"
  }
}
```

### Réponse de l'appareil (topic: `v1/devices/TEST/config/response`)

```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "device_serial": "TEST",
  "status": "applied",
  "message": "Configuration v1.0 appliquée avec succès",
  "timestamp": "2025-11-19T10:30:45.123Z",
  "metadata": {
    "applied_at": "2025-11-19T10:30:45.123Z",
    "file_size": 2048,
    "file_path": "/path/to/downloaded-configs/config_v1.0_TEST_1732012345678.bin",
    "device_serial": "TEST"
  }
}
```

Les statuts possibles:
- `acknowledged` - Configuration reçue, téléchargement en cours
- `applied` - Configuration appliquée avec succès
- `failed` - Échec (avec message d'erreur)

## 🐛 Troubleshooting

### Le simulateur ne se connecte pas au broker

```bash
# Vérifier que le broker MQTT tourne
lsof -i :1883

# Si rien, vérifier que `npm run dev` est bien lancé
# et attend quelques secondes que le broker démarre
```

### L'appareil ne reçoit pas la configuration

**Vérifications:**

1. Le simulateur est-il connecté?
   - Cherchez `✅ Connecté au broker MQTT` dans le terminal 2

2. Le topic est-il correct?
   - Vérifiez que le serial_number est exactement "TEST" (sensible à la casse)

3. Activer les logs MQTT côté serveur:
   ```typescript
   // Dans lib/mqtt/config-sender.ts, ajoutez:
   console.log(`[MQTT] Publishing config to topic: ${topic}`)
   console.log(`[MQTT] Payload:`, JSON.stringify(payload, null, 2))
   ```

### L'URL signée expire (404)

Les URLs signées Supabase expirent après **1 heure**.

Si vous testez plus tard:
- Re-déployez la configuration
- Ou augmentez la durée dans `lib/mqtt/config-sender.ts`:

```typescript
// Ligne ~50
const { data: signedUrlData } = await supabaseAdmin.storage
  .from('device-configs')
  .createSignedUrl(filePath, 3600) // 3600 secondes = 1 heure
  // Changez à 7200 pour 2 heures
```

### Le statut reste "pending" ou "acknowledged"

Causes possibles:

1. **Le simulateur n'envoie pas la réponse "applied"**
   - Vérifiez les logs du simulateur pour des erreurs
   - Vérifiez que le téléchargement s'est terminé

2. **Le handler MQTT ne traite pas les réponses**
   - Vérifiez les logs Next.js pour `[MQTT] Device TEST applied configuration`
   - Le handler doit être initialisé au démarrage

3. **Le deployment_id ne correspond pas**
   - Vérifiez dans les logs que le `deployment_id` est le même dans la requête et la réponse

### Aucun appareil dans la liste

```sql
-- Créer l'appareil manuellement
INSERT INTO devices (serial_number, model, name, manufacturer_id, status)
VALUES ('TEST', 'VOTRE_MODELE', 'Appareil de test', 'VOTRE_MANUFACTURER_ID', 'offline');

-- Vérifier qu'il existe
SELECT * FROM devices WHERE serial_number = 'TEST';
```

## 🎉 Prochaines étapes

Une fois que ce test fonctionne:

1. **Tester avec plusieurs appareils** en parallèle
2. **Tester le déploiement de masse** (sélectionner plusieurs appareils)
3. **Implémenter dans un vrai appareil IoT** (ESP32, Raspberry Pi, etc.)
4. **Ajouter la vérification du hash** (SHA-256) pour l'intégrité
5. **Gérer les retry** en cas d'échec de téléchargement
6. **Activer TLS/SSL** pour sécuriser MQTT en production

## 📚 Fichiers clés à consulter

- **Broker MQTT**: [mqtt-broker/broker.js](mqtt-broker/broker.js)
- **Config Sender**: [lib/mqtt/config-sender.ts](lib/mqtt/config-sender.ts)
- **API Déploiement**: [app/api/config/deploy/route.ts](app/api/config/deploy/route.ts)
- **Simulateur**: [scripts/test-config-deployment.js](scripts/test-config-deployment.js)
- **Types**: [lib/types/config.types.ts](lib/types/config.types.ts)

---

Bon test! 🚀
