# Système de Gestion des Configurations d'Appareils

## 🎯 Fonctionnalités implémentées

✅ **Gestion des modèles d'appareils**
- Création de modèles/types d'appareils par fabricant
- Métadonnées : nom, description, version matérielle, firmware

✅ **Versioning des configurations**
- Upload de fichiers `.bin` avec versioning sémantique
- Hash SHA-256 pour vérification d'intégrité
- Flags : stable, active, obsolète
- Changelog et notes de version

✅ **Déploiement MQTT**
- Envoi de configurations aux appareils via MQTT
- URL signées temporaires (1h) pour téléchargement sécurisé
- Tracking des statuts : pending → sending → sent → acknowledged → applied

✅ **Interface fabricant complète**
- Page de gestion des configurations
- Upload de nouvelles versions
- Déploiement sur multiple appareils
- Historique des déploiements en temps réel

## 📁 Fichiers créés

### Migrations SQL
```
supabase/migrations/
├── 008_device_configurations.sql    # Tables et RLS
└── 009_storage_device_configs.sql   # Bucket Supabase Storage
```

### Types TypeScript
```
lib/types/
├── config.types.ts                   # Types et utilitaires
└── database.types.ts                 # Types DB (mis à jour)
```

### API Routes
```
app/api/config/
├── upload/route.ts                   # Upload de fichier .bin
├── download/[versionId]/route.ts     # Téléchargement
└── deploy/route.ts                   # Déploiement sur appareils
```

### Services MQTT
```
lib/mqtt/
└── config-sender.ts                  # Service d'envoi MQTT
```

### Composants React
```
components/manufacturer/
├── device-config-management.tsx      # Gestionnaire principal
├── create-model-dialog.tsx           # Créer un modèle
├── upload-config-dialog.tsx          # Upload configuration
├── model-config-list.tsx             # Liste des versions
├── deploy-config-dialog.tsx          # Déployer config
└── deployments-history.tsx           # Historique
```

### Pages
```
app/dashboard/manufacturer/
├── configurations/page.tsx           # Page principale
└── deployments/page.tsx              # Historique déploiements
```

### Documentation
```
docs/
├── CONFIGURATION_SYSTEM.md           # Documentation complète
└── CONFIGURATION_QUICKSTART.md       # Guide de démarrage
```

## 🗄️ Schéma de base de données

### Tables principales

**device_models**
```sql
- id (UUID, PK)
- manufacturer_id (UUID, FK → manufacturers)
- model_name (VARCHAR, unique par fabricant)
- description (TEXT)
- hardware_version (VARCHAR)
- default_firmware_version (VARCHAR)
- metadata (JSONB)
- created_at, updated_at
```

**device_config_versions**
```sql
- id (UUID, PK)
- model_id (UUID, FK → device_models)
- manufacturer_id (UUID, FK → manufacturers)
- version (VARCHAR, unique par modèle)
- version_name (VARCHAR)
- description, changelog (TEXT)
- file_path, file_name (VARCHAR)
- file_size (BIGINT)
- file_hash (VARCHAR) -- SHA-256
- config_metadata (JSONB)
- is_active, is_stable, is_deprecated (BOOLEAN)
- created_by (UUID, FK → auth.users)
- created_at, updated_at
```

**device_config_deployments**
```sql
- id (UUID, PK)
- device_id (UUID, FK → devices)
- config_version_id (UUID, FK → device_config_versions)
- status (VARCHAR) -- pending, sending, sent, acknowledged, applied, failed
- mqtt_topic, mqtt_message_id (VARCHAR)
- deployment_result, error_message (TEXT)
- device_response (JSONB)
- scheduled_at, sent_at, acknowledged_at, applied_at, failed_at (TIMESTAMPTZ)
- deployed_by (UUID, FK → auth.users)
- metadata (JSONB)
- created_at, updated_at
```

### Colonnes ajoutées

**devices**
```sql
+ model_id (UUID, FK → device_models)
+ current_config_version_id (UUID, FK → device_config_versions)
```

## 🔐 Sécurité

### Row Level Security (RLS)

- **device_models** : Fabricants voient seulement leurs modèles
- **device_config_versions** : Fabricants voient seulement leurs configs
- **device_config_deployments** : Fabricants/laboratoires voient leurs appareils
- **Admins** : Accès complet à tout

### Supabase Storage

- **Bucket privé** : `device-configs`
- **Politiques** : Upload/download uniquement dans dossier fabricant
- **Structure** : `{manufacturer_id}/{model_id}/{version}/{filename}`
- **Limite** : 50 MB par fichier

### Intégrité des fichiers

- Hash **SHA-256** calculé à l'upload
- Stocké en base de données
- L'appareil doit vérifier le hash après téléchargement

## 📡 Protocole MQTT

### Topics

**Envoi de configuration**
```
Topic: v1/devices/{serial_number}/config
QoS: 1

Payload:
{
  "deployment_id": "uuid",
  "config_version_id": "uuid",
  "version": "1.0.0",
  "file_url": "https://...",  // URL signée 1h
  "file_hash": "sha256...",
  "file_size": 12345,
  "metadata": {}
}
```

**Réponse de l'appareil**
```
Topic: v1/devices/{serial_number}/config/response
QoS: 1

Payload:
{
  "deployment_id": "uuid",
  "status": "acknowledged|applied|failed",
  "error": "optional error message",
  "details": {}
}
```

## 🚀 Déploiement

### 1. Migrations SQL

```bash
# Via Supabase CLI
supabase db push

# Ou manuellement dans SQL Editor
# 1. Exécuter 008_device_configurations.sql
# 2. Exécuter 009_storage_device_configs.sql
```

### 2. Vérifier le bucket Storage

Dans **Supabase Dashboard → Storage** :
- Bucket `device-configs` doit exister
- Privé, 50 MB max

### 3. Tester

1. Créer un modèle : `/dashboard/manufacturer/configurations`
2. Uploader une config
3. Déployer sur un appareil de test
4. Vérifier dans `/dashboard/manufacturer/deployments`

## 💡 Utilisation

### Fabricant

**1. Créer un modèle**
```
/dashboard/manufacturer/configurations
→ "Nouveau modèle"
→ Nom: AIRSAMPLER-3000
```

**2. Uploader une configuration**
```
Onglet du modèle
→ "Nouvelle configuration"
→ Fichier .bin, version 1.0.0
→ Marquer comme stable
```

**3. Déployer**
```
→ "Déployer"
→ Sélectionner version + appareils
→ Cliquer "Déployer"
```

**4. Monitorer**
```
/dashboard/manufacturer/deployments
→ Voir statuts en temps réel
```

### Appareil IoT

```python
# Écouter les configurations
mqtt.subscribe(f"v1/devices/{SERIAL}/config")

# Recevoir config
def on_config(payload):
    # 1. Télécharger fichier
    file = requests.get(payload['file_url']).content

    # 2. Vérifier hash
    if sha256(file) != payload['file_hash']:
        return error

    # 3. Sauvegarder
    save('/config.bin', file)

    # 4. Appliquer
    apply_config()

    # 5. Confirmer
    mqtt.publish(f"v1/devices/{SERIAL}/config/response", {
        'deployment_id': payload['deployment_id'],
        'status': 'applied'
    })
```

## 📊 Flux de données

```
Fabricant Interface
    ↓ Upload .bin
API /config/upload
    ↓ Calcul hash + Storage
Supabase Storage (device-configs)
    ↓
Database (device_config_versions)

Fabricant sélectionne appareil
    ↓
API /config/deploy
    ↓ Crée deployment + URL signée
MQTT Broker
    ↓ Topic: v1/devices/{serial}/config
Appareil IoT
    ↓ Télécharge depuis URL
    ↓ Vérifie hash
    ↓ Applique config
    ↓ Envoie réponse MQTT
Backend reçoit réponse
    ↓ Mise à jour deployment status
    ↓ Mise à jour device.current_config_version_id
```

## 🎨 Interface utilisateur

### Page Configurations

```
┌─────────────────────────────────────────┐
│ Gestion des configurations             │
│ Gérez les modèles et configurations    │
├─────────────────────────────────────────┤
│ Modèles d'appareils                     │
│ 3 modèles enregistrés  [+ Nouveau]     │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ [AIRSAMPLER-3000] [MODEL-X] [PRO-5000] │ ← Tabs
├─────────────────────────────────────────┤
│ 📦 AIRSAMPLER-3000                      │
│ Version matérielle HW-1.0               │
│                [Déployer] [+ Config]    │
├─────────────────────────────────────────┤
│ Version │ Nom       │ Statut  │ Actions│
├─────────┼───────────┼─────────┼────────┤
│ 1.2.0   │ Hiver24   │ ✓Stable │ [⬇]   │
│ 1.1.0   │ Automne23 │ Active  │ [⬇]   │
│ 1.0.0   │ Initial   │ Active  │ [⬇]   │
└─────────────────────────────────────────┘
```

### Page Déploiements

```
┌─────────────────────────────────────────┐
│ Historique des déploiements             │
│ Suivez l'état des déploiements          │
├─────────────────────────────────────────┤
│ Appareil      │ Config  │ Statut        │
├───────────────┼─────────┼───────────────┤
│ AIR-001       │ v1.2.0  │ ✅ Applied    │
│ Lab Nord      │         │ 2min ago      │
├───────────────┼─────────┼───────────────┤
│ AIR-002       │ v1.2.0  │ 📤 Sending    │
│ Lab Sud       │         │ Just now      │
├───────────────┼─────────┼───────────────┤
│ AIR-003       │ v1.1.0  │ ❌ Failed     │
│ Lab Est       │         │ Hash mismatch │
└─────────────────────────────────────────┘
```

## 📚 Documentation

- **[CONFIGURATION_SYSTEM.md](./docs/CONFIGURATION_SYSTEM.md)** - Documentation technique complète
- **[CONFIGURATION_QUICKSTART.md](./docs/CONFIGURATION_QUICKSTART.md)** - Guide de démarrage rapide

## 🔧 Maintenance

### Surveillance recommandée

1. **Taux de succès** : Déploiements applied / total
2. **Temps moyen** : De "pending" à "applied"
3. **Erreurs fréquentes** : Hash mismatch, timeout, etc.
4. **Stockage** : Espace utilisé dans bucket
5. **Versions actives** : Nombre par modèle

### Nettoyage

```sql
-- Déprécier anciennes versions
UPDATE device_config_versions
SET is_deprecated = true, deprecation_reason = 'Version obsolète'
WHERE created_at < NOW() - INTERVAL '1 year'
  AND is_stable = false;

-- Supprimer déploiements anciens (optionnel)
DELETE FROM device_config_deployments
WHERE created_at < NOW() - INTERVAL '6 months'
  AND status IN ('applied', 'cancelled');
```

## 🎯 Prochaines étapes

**Implémentations futures possibles** :

1. Rollback automatique en cas d'échec
2. Déploiement progressif (canary deployment)
3. Tests automatiques pré-déploiement
4. Notifications en temps réel (WebSocket)
5. Dashboard analytique avec graphiques
6. Planification de déploiements
7. Groupes d'appareils pour déploiement massif
8. A/B testing de configurations

## 📞 Support

Pour toute question sur ce système :
- Documentation : `docs/CONFIGURATION_*.md`
- Code source : Voir fichiers listés ci-dessus
- Issues : Créer une issue GitHub
