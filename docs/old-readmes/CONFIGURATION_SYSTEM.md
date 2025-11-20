# Système de Gestion des Configurations d'Appareils

## Vue d'ensemble

Le système de gestion des configurations permet aux fabricants de :
- Créer des modèles d'appareils
- Uploader des fichiers de configuration (.bin) avec versioning
- Déployer des configurations sur des appareils via MQTT
- Suivre l'historique des déploiements

## Architecture

### Base de données

#### Tables créées

1. **`device_models`** - Types/modèles d'appareils
   - Stocke les différents modèles d'appareils du fabricant
   - Contient : nom, description, version matérielle, firmware par défaut

2. **`device_config_versions`** - Versions de configurations
   - Stocke les métadonnées des fichiers de configuration
   - Support du versioning sémantique (1.0.0, 2.1.3, etc.)
   - Flags : `is_active`, `is_stable`, `is_deprecated`
   - Hash SHA-256 pour vérification d'intégrité

3. **`device_config_deployments`** - Historique des déploiements
   - Suit les déploiements de configurations sur les appareils
   - Statuts : pending, sending, sent, acknowledged, applied, failed, cancelled
   - Timestamps pour chaque étape du processus

#### Relations

```
manufacturers ──< device_models ──< device_config_versions
                      │                      │
                      └──< devices ──< device_config_deployments
```

### Stockage des fichiers

- **Bucket Supabase Storage** : `device-configs`
- **Structure** : `{manufacturer_id}/{model_id}/{version}/{filename}`
- **Sécurité** : Bucket privé avec politiques RLS
- **Limite** : 50 MB par fichier
- **Types acceptés** : `.bin`, `application/octet-stream`

### Communication MQTT

#### Topics utilisés

1. **Envoi de configuration** : `v1/devices/{serial_number}/config`
   ```json
   {
     "deployment_id": "uuid",
     "config_version_id": "uuid",
     "version": "1.0.0",
     "file_url": "https://...",
     "file_hash": "sha256...",
     "file_size": 12345,
     "metadata": {}
   }
   ```

2. **Réponse de l'appareil** : `v1/devices/{serial_number}/config/response`
   ```json
   {
     "deployment_id": "uuid",
     "status": "acknowledged|applied|failed",
     "error": "optional error message",
     "details": {}
   }
   ```

## Utilisation

### 1. Créer un modèle d'appareil

**Interface** : `/dashboard/manufacturer/configurations`

1. Cliquer sur "Nouveau modèle"
2. Remplir :
   - Nom du modèle (ex: AIRSAMPLER-3000)
   - Description (optionnel)
   - Version matérielle (ex: HW-1.0)
   - Firmware par défaut (ex: 1.0.0)

### 2. Uploader une configuration

**Interface** : Onglet du modèle → "Nouvelle configuration"

1. Sélectionner le fichier `.bin`
2. Renseigner :
   - **Version** (format X.Y.Z obligatoire)
   - Nom de version (ex: "Config Production Hiver 2024")
   - Description
   - Notes de version (changelog)
   - Cocher "Version stable" si applicable

**Validation** :
- Format de version : semantic versioning obligatoire
- Unicité : une seule version X.Y.Z par modèle
- Hash calculé automatiquement (SHA-256)

### 3. Déployer une configuration

**Interface** : Onglet du modèle → "Déployer"

1. Sélectionner la version de configuration
2. Sélectionner les appareils cibles
   - Seulement les appareils de ce modèle sont affichés
   - Indicateur si l'appareil a déjà cette version
3. Cliquer sur "Déployer"

**Processus** :
1. Création de l'enregistrement de déploiement (statut: `pending`)
2. Génération d'une URL signée (validité: 1h)
3. Envoi du message MQTT (statut: `sending` → `sent`)
4. L'appareil télécharge et applique la config
5. L'appareil envoie une réponse (statut: `acknowledged` → `applied`)

### 4. Suivre les déploiements

**Interface** : `/dashboard/manufacturer/deployments`

Affiche pour chaque déploiement :
- Appareil cible
- Version de configuration
- Statut actuel avec icône
- Utilisateur ayant initié le déploiement
- Dates de création et dernière mise à jour
- Messages d'erreur si échec

**Refresh automatique** : Toutes les 10 secondes

## API Routes

### POST `/api/config/upload`

Upload d'un fichier de configuration

**FormData** :
```
file: File (.bin)
model_id: UUID
manufacturer_id: UUID
version: string (X.Y.Z)
version_name?: string
description?: string
changelog?: string
is_stable: boolean
```

**Response** :
```json
{
  "success": true,
  "data": { /* config_version */ },
  "message": "Configuration uploadée avec succès"
}
```

### GET `/api/config/download/[versionId]`

Télécharger une configuration

**Response** :
```json
{
  "success": true,
  "data": {
    "url": "https://signed-url...",
    "file_name": "config.bin",
    "file_size": 12345,
    "version": "1.0.0",
    "expires_in": 3600
  }
}
```

### POST `/api/config/deploy`

Déployer une configuration sur un appareil

**Body** :
```json
{
  "device_id": "uuid",
  "config_version_id": "uuid",
  "scheduled_at": "ISO8601 date (optional)"
}
```

**Response** :
```json
{
  "success": true,
  "data": { /* deployment */ },
  "message": "Déploiement créé et envoi en cours"
}
```

### GET `/api/config/deploy`

Liste des déploiements

**Query params** :
- `device_id` (optionnel)
- `config_version_id` (optionnel)
- `status` (optionnel)

## Sécurité

### Row Level Security (RLS)

**device_models** :
- Les fabricants ne voient que leurs modèles
- Les admins voient tout

**device_config_versions** :
- Les fabricants ne voient que leurs configurations
- Les admins voient tout

**device_config_deployments** :
- Les fabricants voient les déploiements de leurs appareils
- Les laboratoires voient les déploiements de leurs appareils
- Les admins voient tout

### Supabase Storage

**Politiques** :
- Upload : Uniquement dans le dossier de son fabricant
- Download : Uniquement ses fichiers
- Format du chemin : `{manufacturer_id}/*`

### Validation des fichiers

1. **Taille** : Maximum 50 MB
2. **Type MIME** : `application/octet-stream`, `application/bin`
3. **Hash** : SHA-256 calculé et stocké
4. **Intégrité** : L'appareil doit vérifier le hash après téléchargement

## Flux de données complet

### Upload de configuration

```
Fabricant (Browser)
  → FormData avec fichier .bin
  → API /api/config/upload
    → Validation
    → Calcul hash SHA-256
    → Upload vers Supabase Storage
    → Insertion dans device_config_versions
  → Succès
```

### Déploiement de configuration

```
Fabricant (Browser)
  → Sélection appareil + version
  → API /api/config/deploy
    → Création deployment (status: pending)
    → Génération URL signée (1h)
    → Envoi MQTT (status: sending → sent)
      Topic: v1/devices/{serial}/config
      Payload: { deployment_id, file_url, hash, ... }

Appareil IoT
  ← Réception MQTT config
  → Téléchargement fichier depuis URL signée
  → Vérification hash SHA-256
  → Application configuration
  → Envoi réponse MQTT
    Topic: v1/devices/{serial}/config/response
    Payload: { deployment_id, status: "applied" }

Backend
  ← Réception réponse MQTT
  → Mise à jour deployment (status: applied)
  → Mise à jour device.current_config_version_id
```

## Types de statuts de déploiement

| Statut | Description | Icône |
|--------|-------------|-------|
| `pending` | En attente d'envoi | ⏳ |
| `sending` | Envoi en cours | 📤 |
| `sent` | Envoyé via MQTT | ✉️ |
| `acknowledged` | Reçu par l'appareil | 👁️ |
| `applied` | Appliqué avec succès | ✅ |
| `failed` | Échec | ❌ |
| `cancelled` | Annulé | 🚫 |

## Migration et déploiement

### 1. Appliquer les migrations SQL

```bash
# Migration 008 : Tables de configuration
psql -f supabase/migrations/008_device_configurations.sql

# Migration 009 : Stockage Supabase
psql -f supabase/migrations/009_storage_device_configs.sql
```

Ou via Supabase Dashboard :
1. SQL Editor
2. Copier-coller le contenu des fichiers
3. Exécuter

### 2. Créer le bucket Storage

Si pas créé automatiquement :
1. Supabase Dashboard → Storage
2. Créer bucket `device-configs`
3. Public: Non
4. File size limit: 52428800 (50 MB)

### 3. Vérifier les politiques RLS

```sql
-- Vérifier les politiques sur device_models
SELECT * FROM pg_policies WHERE tablename = 'device_models';

-- Vérifier les politiques sur device_config_versions
SELECT * FROM pg_policies WHERE tablename = 'device_config_versions';
```

## Implémentation côté appareil (IoT)

### Écouter les configurations

```python
import paho.mqtt.client as mqtt
import requests
import hashlib

def on_message(client, userdata, message):
    if 'config' in message.topic:
        handle_config_update(message.payload)

def handle_config_update(payload):
    data = json.loads(payload)

    # Télécharger le fichier
    response = requests.get(data['file_url'])
    file_content = response.content

    # Vérifier le hash
    calculated_hash = hashlib.sha256(file_content).hexdigest()
    if calculated_hash != data['file_hash']:
        send_response(data['deployment_id'], 'failed',
                     error='Hash mismatch')
        return

    # Sauvegarder et appliquer
    with open('/config/device.bin', 'wb') as f:
        f.write(file_content)

    # Appliquer la configuration
    apply_config('/config/device.bin')

    # Confirmer
    send_response(data['deployment_id'], 'applied')

def send_response(deployment_id, status, error=None):
    topic = f"v1/devices/{SERIAL_NUMBER}/config/response"
    payload = {
        'deployment_id': deployment_id,
        'status': status,
        'error': error
    }
    client.publish(topic, json.dumps(payload))

# S'abonner
client.subscribe(f"v1/devices/{SERIAL_NUMBER}/config")
client.on_message = on_message
```

## Monitoring et dépannage

### Logs à vérifier

1. **Console Next.js** : Erreurs d'upload/déploiement
2. **MQTT Broker logs** : Messages config envoyés/reçus
3. **Supabase logs** : Erreurs SQL, Storage
4. **Logs appareil** : Téléchargement et application config

### Problèmes courants

**Upload échoue** :
- Vérifier taille fichier < 50 MB
- Vérifier format version (X.Y.Z)
- Vérifier droits fabricant

**Déploiement reste en "pending"** :
- Vérifier connexion MQTT broker
- Vérifier appareil est en ligne
- Vérifier topic MQTT correct

**Appareil ne reçoit pas la config** :
- Vérifier souscription au topic `v1/devices/{serial}/config`
- Vérifier appareil connecté au broker
- Vérifier URL signée non expirée (1h)

**Hash mismatch** :
- Fichier corrompu pendant transfert
- Problème de calcul hash
- Réessayer le déploiement

## Évolutions futures

### Fonctionnalités possibles

1. **Rollback automatique** : Retour à la version précédente si échec
2. **Déploiement progressif** : Déployer sur 10% des appareils d'abord
3. **Planification** : Déploiements programmés (off-peak hours)
4. **Validation pré-déploiement** : Tests automatiques sur appareil de dev
5. **Notifications** : Alertes en temps réel des déploiements
6. **Statistiques** : Dashboards de succès/échec par version
7. **A/B Testing** : Comparer performances entre versions
8. **Expiration de versions** : Dépréciation automatique après X mois

## Support

Pour toute question ou problème :
- Documentation technique : `/docs`
- Issues GitHub : [lien]
- Contact support : support@cloudcode.com
