# Architecture Base de Données - Legend'AIR

## 📋 Table des matières
1. [Vue d'ensemble](#vue-densemble)
2. [Schéma des tables](#schéma-des-tables)
3. [Relations](#relations)
4. [Row Level Security (RLS)](#row-level-security-rls)
5. [Storage](#storage)
6. [Index et optimisations](#index-et-optimisations)

---

## 🗄️ Vue d'ensemble

**Base de données:** PostgreSQL (Supabase)
**ORM:** Supabase Client (wrapper autour de PostgREST)
**Authentification:** Supabase Auth
**Storage:** Supabase Storage (fichiers `.bin`)

### Tables principales

```
profiles                    # Utilisateurs (admin/manufacturer)
manufacturers               # Fabricants d'appareils
user_manufacturers          # Relation users ↔ manufacturers
devices                     # Appareils IoT
device_profiles             # Profils d'appareils (obsolète?)
device_config_versions      # Versions de firmware (.bin)
device_config_deployments   # Historique déploiements
device_telemetry            # Données temps réel des appareils
```

---

## 📊 Schéma des tables

### 1. `profiles`
**Rôle:** Informations utilisateurs (extension de auth.users)

| Colonne | Type | Description | Contraintes |
|---------|------|-------------|-------------|
| `id` | UUID | ID utilisateur (clé étrangère vers auth.users) | PRIMARY KEY, REFERENCES auth.users |
| `email` | TEXT | Email | UNIQUE, NOT NULL |
| `full_name` | TEXT | Nom complet | |
| `role` | TEXT | Rôle: 'admin' ou 'manufacturer' | NOT NULL, DEFAULT 'manufacturer' |
| `created_at` | TIMESTAMPTZ | Date de création | DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | Dernière modification | DEFAULT NOW() |

**Index:**
- `profiles_pkey` sur `id`
- `profiles_email_key` sur `email`
- `profiles_role_idx` sur `role`

---

### 2. `manufacturers`
**Rôle:** Fabricants d'appareils (Legend'AIR, etc.)

| Colonne | Type | Description | Contraintes |
|---------|------|-------------|-------------|
| `id` | UUID | Identifiant unique | PRIMARY KEY, DEFAULT uuid_generate_v4() |
| `name` | TEXT | Nom du fabricant | NOT NULL, UNIQUE |
| `description` | TEXT | Description | |
| `contact_email` | TEXT | Email de contact | |
| `created_at` | TIMESTAMPTZ | Date de création | DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | Dernière modification | DEFAULT NOW() |

**Exemple:**
```json
{
  "id": "dc11d359-fb08-49c2-8e18-a023ac55ba63",
  "name": "Legend'AIR",
  "description": "Fabricant d'appareils de prélèvement d'air",
  "contact_email": "contact@legendair.fr"
}
```

---

### 3. `user_manufacturers`
**Rôle:** Table de jonction (Many-to-Many entre users et manufacturers)

| Colonne | Type | Description | Contraintes |
|---------|------|-------------|-------------|
| `id` | UUID | Identifiant unique | PRIMARY KEY |
| `user_id` | UUID | Référence utilisateur | REFERENCES profiles(id) ON DELETE CASCADE |
| `manufacturer_id` | UUID | Référence fabricant | REFERENCES manufacturers(id) ON DELETE CASCADE |
| `role` | TEXT | Rôle spécifique au fabricant | |
| `created_at` | TIMESTAMPTZ | Date d'attribution | DEFAULT NOW() |

**Index:**
- `UNIQUE(user_id, manufacturer_id)` - Un user ne peut être lié qu'une fois à un manufacturer

**Utilisation:**
- Permet de limiter l'accès d'un utilisateur manufacturer à ses propres appareils
- Un admin n'a pas besoin d'être dans cette table (accès global)

---

### 4. `devices`
**Rôle:** Appareils IoT connectés

| Colonne | Type | Description | Contraintes |
|---------|------|-------------|-------------|
| `id` | UUID | Identifiant unique | PRIMARY KEY |
| `serial_number` | TEXT | Numéro de série | UNIQUE, NOT NULL |
| `name` | TEXT | Nom de l'appareil | |
| `model` | TEXT | Modèle (ex: "Legend'AIR V1.0") | |
| `manufacturer_id` | UUID | Fabricant | REFERENCES manufacturers(id) |
| `status` | TEXT | online, offline, maintenance | DEFAULT 'offline' |
| `current_config_version_id` | UUID | Version firmware actuelle | REFERENCES device_config_versions(id) |
| `last_seen_at` | TIMESTAMPTZ | Dernière connexion MQTT | |
| `metadata` | JSONB | Métadonnées (GPS, etc.) | |
| `created_at` | TIMESTAMPTZ | Date de création | DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | Dernière modification | DEFAULT NOW() |

**Index:**
- `devices_serial_number_key` sur `serial_number` (UNIQUE)
- `devices_manufacturer_id_idx` sur `manufacturer_id`
- `devices_status_idx` sur `status`

**Exemple:**
```json
{
  "id": "cf56cdeb-d09e-472a-8978-ce98af57fd33",
  "serial_number": "test",
  "name": "test",
  "model": "Legend'AIR V1.0",
  "manufacturer_id": "dc11d359-fb08-49c2-8e18-a023ac55ba63",
  "status": "online",
  "current_config_version_id": "bb8fd193-119d-4d61-a8c4-a39d102dc174",
  "last_seen_at": "2025-11-19T15:46:24Z"
}
```

---

### 5. `device_config_versions`
**Rôle:** Versions de firmware (.bin files)

| Colonne | Type | Description | Contraintes |
|---------|------|-------------|-------------|
| `id` | UUID | Identifiant unique | PRIMARY KEY |
| `version` | TEXT | Numéro de version (ex: "1.0.0") | NOT NULL |
| `version_name` | TEXT | Nom descriptif | |
| `model_name` | TEXT | Modèle cible | NOT NULL |
| `manufacturer_id` | UUID | Fabricant | REFERENCES manufacturers(id) |
| `file_path` | TEXT | Chemin dans Supabase Storage | NOT NULL |
| `file_name` | TEXT | Nom original du fichier | |
| `file_size` | BIGINT | Taille en octets | |
| `file_hash` | TEXT | Hash SHA256 du fichier | |
| `config_metadata` | JSONB | Métadonnées extraites du .bin | |
| `is_active` | BOOLEAN | Version disponible au déploiement | DEFAULT true |
| `created_at` | TIMESTAMPTZ | Date de création | DEFAULT NOW() |
| `created_by` | UUID | Utilisateur créateur | REFERENCES profiles(id) |

**Index:**
- `device_config_versions_pkey` sur `id`
- `device_config_versions_manufacturer_model_idx` sur `(manufacturer_id, model_name)`

**Exemple:**
```json
{
  "id": "bb8fd193-119d-4d61-a8c4-a39d102dc174",
  "version": "1.0.0",
  "version_name": "Version initiale",
  "model_name": "Legend'AIR V1.0",
  "manufacturer_id": "dc11d359-fb08-49c2-8e18-a023ac55ba63",
  "file_path": "dc11d359-fb08-49c2-8e18-a023ac55ba63/Legend'AIR V1.0/1.0.0/test-config-v1.bin",
  "file_name": "test-config-v1.bin",
  "file_size": 64,
  "file_hash": "abc123...",
  "is_active": true
}
```

---

### 6. `device_config_deployments`
**Rôle:** Historique des déploiements de firmware

| Colonne | Type | Description | Contraintes |
|---------|------|-------------|-------------|
| `id` | UUID | Identifiant unique | PRIMARY KEY |
| `device_id` | UUID | Appareil cible | REFERENCES devices(id) ON DELETE CASCADE |
| `config_version_id` | UUID | Version déployée | REFERENCES device_config_versions(id) |
| `status` | TEXT | État du déploiement | NOT NULL |
| `mqtt_topic` | TEXT | Topic MQTT utilisé | |
| `mqtt_message_id` | TEXT | ID du message MQTT | |
| `scheduled_at` | TIMESTAMPTZ | Date programmée | |
| `sent_at` | TIMESTAMPTZ | Date d'envoi MQTT | |
| `acknowledged_at` | TIMESTAMPTZ | Date ACK appareil | |
| `applied_at` | TIMESTAMPTZ | Date application firmware | |
| `failed_at` | TIMESTAMPTZ | Date d'échec | |
| `error_message` | TEXT | Message d'erreur | |
| `device_response` | JSONB | Réponse complète de l'appareil | |
| `deployed_by` | UUID | Utilisateur déployeur | REFERENCES profiles(id) |
| `metadata` | JSONB | Métadonnées additionnelles | |
| `created_at` | TIMESTAMPTZ | Date de création | DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | Dernière modification | DEFAULT NOW() |

**Statuts possibles:**
- `pending` : En attente d'envoi
- `sending` : En cours d'envoi MQTT
- `sent` : Envoyé, en attente ACK
- `acknowledged` : Appareil a reçu
- `applied` : Firmware appliqué avec succès ✅
- `failed` : Échec ❌

**Index:**
- `device_config_deployments_pkey` sur `id`
- `device_config_deployments_device_id_idx` sur `device_id`
- `device_config_deployments_status_idx` sur `status`
- `device_config_deployments_created_at_idx` sur `created_at DESC`

**Workflow des statuts:**
```
pending → sending → sent → acknowledged → applied
                      ↓
                   failed
```

**Exemple:**
```json
{
  "id": "1eff1bd4-2070-4c6a-a8c1-4a9048256191",
  "device_id": "cf56cdeb-d09e-472a-8978-ce98af57fd33",
  "config_version_id": "bb8fd193-119d-4d61-a8c4-a39d102dc174",
  "status": "applied",
  "mqtt_topic": "v1/devices/test/config",
  "sent_at": "2025-11-19T15:46:39Z",
  "acknowledged_at": "2025-11-19T15:46:42Z",
  "applied_at": "2025-11-19T15:46:42Z",
  "deployed_by": "21da84f8-5e17-46f8-ac9e-7c238beafc55",
  "device_response": {
    "status": "applied",
    "details": "Firmware v1.0.0 appliqué avec succès"
  }
}
```

---

### 7. `device_telemetry`
**Rôle:** Données de télémétrie temps réel

| Colonne | Type | Description | Contraintes |
|---------|------|-------------|-------------|
| `id` | UUID | Identifiant unique | PRIMARY KEY |
| `device_id` | UUID | Appareil source | REFERENCES devices(id) ON DELETE CASCADE |
| `ts` | BIGINT | Timestamp Unix (ms) | NOT NULL |
| `received_at` | TIMESTAMPTZ | Date réception serveur | DEFAULT NOW() |
| `temperature` | NUMERIC | Température (°C) | |
| `pressure` | NUMERIC | Pression (hPa) | |
| `humidity` | NUMERIC | Humidité (%) | |
| `flow_rate` | NUMERIC | Débit (L/min) | |
| `back_pressure` | NUMERIC | Contre-pression | |
| `battery_level` | NUMERIC | Niveau batterie (%) | |
| `latitude` | NUMERIC | GPS Latitude | |
| `longitude` | NUMERIC | GPS Longitude | |
| `metadata` | JSONB | Données additionnelles | |
| `created_at` | TIMESTAMPTZ | Date création | DEFAULT NOW() |

**Index:**
- `device_telemetry_pkey` sur `id`
- `device_telemetry_device_id_ts_idx` sur `(device_id, ts DESC)`
- `device_telemetry_ts_idx` sur `ts DESC`

**Exemple:**
```json
{
  "id": "...",
  "device_id": "cf56cdeb-d09e-472a-8978-ce98af57fd33",
  "ts": 1700000000000,
  "temperature": 22.5,
  "humidity": 45.0,
  "flow_rate": 2.0,
  "battery_level": 85,
  "latitude": 48.8566,
  "longitude": 2.3522
}
```

---

## 🔗 Relations

### Diagramme ERD (Entity-Relationship Diagram)

```
┌─────────────────┐
│   auth.users    │
│  (Supabase)     │
└────────┬────────┘
         │
         │ 1:1
         ▼
┌─────────────────┐
│    profiles     │◄──────────┐
│  (extensions)   │            │
└────────┬────────┘            │
         │                     │
         │ N:M                 │ created_by
         ▼                     │
┌─────────────────┐            │
│user_manufacturers│           │
└────────┬────────┘            │
         │                     │
         │ N:1                 │
         ▼                     │
┌─────────────────┐            │
│ manufacturers   │            │
└────────┬────────┘            │
         │                     │
         │ 1:N                 │
         ▼                     │
┌─────────────────┐            │
│    devices      │◄───────────┤
└────────┬───┬────┘            │
         │   │                 │
         │   │ current_config  │
         │   │                 │
         │   └─────────┐       │
         │             │       │
         │ 1:N         │ N:1   │
         ▼             ▼       │
┌─────────────────┐ ┌──────────────────┐
│device_telemetry │ │device_config_    │
│                 │ │  versions        │
└─────────────────┘ └─────────┬────────┘
                              │
                              │ 1:N
                              ▼
                    ┌──────────────────┐
                    │device_config_    │
                    │  deployments     │
                    └──────────────────┘
```

### Relations détaillées

1. **profiles ↔ manufacturers** (Many-to-Many via `user_manufacturers`)
   - Un utilisateur peut gérer plusieurs manufacturers
   - Un manufacturer peut avoir plusieurs utilisateurs

2. **manufacturers → devices** (One-to-Many)
   - Un manufacturer possède plusieurs devices
   - Un device appartient à un seul manufacturer

3. **devices → device_telemetry** (One-to-Many)
   - Un device génère beaucoup de télémétrie
   - Cascade DELETE : Si device supprimé, télémétrie aussi

4. **device_config_versions → device_config_deployments** (One-to-Many)
   - Une version peut être déployée sur plusieurs appareils
   - Un déploiement cible une seule version

5. **devices → device_config_deployments** (One-to-Many)
   - Un device peut avoir plusieurs déploiements (historique)
   - Un déploiement cible un seul device

6. **devices.current_config_version_id** (Foreign Key)
   - Référence vers la version actuellement installée
   - Nullable (appareil sans config)

---

## 🔒 Row Level Security (RLS)

### Politique générale

**RLS est activé sur toutes les tables** pour sécuriser les données.

### Stratégie d'accès

#### Côté client (navigateur)
```typescript
// RLS actif - Accès limité selon user
const supabase = createClient()
```

#### Côté serveur (API Routes)
```typescript
// Bypass RLS avec Service Role Key
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
```

### Politiques RLS typiques

#### Table `devices`
```sql
-- SELECT : Admin voit tout, Manufacturer voit ses devices
CREATE POLICY "select_devices" ON devices
FOR SELECT USING (
  auth.uid() IN (
    SELECT user_id FROM profiles WHERE role = 'admin'
  )
  OR
  manufacturer_id IN (
    SELECT manufacturer_id FROM user_manufacturers
    WHERE user_id = auth.uid()
  )
);

-- INSERT : Seulement son manufacturer
CREATE POLICY "insert_devices" ON devices
FOR INSERT WITH CHECK (
  manufacturer_id IN (
    SELECT manufacturer_id FROM user_manufacturers
    WHERE user_id = auth.uid()
  )
);
```

#### Table `device_config_versions`
```sql
-- Admin ou manufacturer owner
CREATE POLICY "select_config_versions" ON device_config_versions
FOR SELECT USING (
  auth.uid() IN (
    SELECT user_id FROM profiles WHERE role = 'admin'
  )
  OR
  manufacturer_id IN (
    SELECT manufacturer_id FROM user_manufacturers
    WHERE user_id = auth.uid()
  )
);
```

**Note:** Dans le code actuel, nous contournons systématiquement RLS avec `supabaseAdmin` car les politiques exactes peuvent varier.

---

## 📦 Storage

### Bucket: `device-configs`

**Rôle:** Stockage des fichiers firmware (`.bin`)

**Structure:**
```
device-configs/
├── {manufacturer_id}/
│   ├── {model_name}/
│   │   ├── {version}/
│   │   │   └── {filename}.bin
```

**Exemple:**
```
device-configs/
├── dc11d359-fb08-49c2-8e18-a023ac55ba63/
│   ├── Legend'AIR V1.0/
│   │   ├── 1.0.0/
│   │   │   └── test-config-v1.bin
│   │   ├── 1.1.0/
│   │   │   └── firmware-v1.1.bin
```

### Accès au storage

**Upload (API Route):**
```typescript
const { data, error } = await supabaseAdmin.storage
  .from('device-configs')
  .upload(filePath, file, {
    contentType: 'application/octet-stream',
    upsert: false
  })
```

**Génération URL signée (1h de validité):**
```typescript
const { data, error } = await supabaseAdmin.storage
  .from('device-configs')
  .createSignedUrl(filePath, 3600) // 3600 secondes = 1h

// Retourne:
{
  signedUrl: "https://lznwvypndjuadkwgucde.supabase.co/storage/v1/object/sign/device-configs/...?token=..."
}
```

**Download (Appareil IoT):**
```bash
curl -o firmware.bin "{signedUrl}"
```

---

## ⚡ Index et optimisations

### Index essentiels

```sql
-- Recherche rapide par serial_number
CREATE UNIQUE INDEX devices_serial_number_idx ON devices(serial_number);

-- Filtrage par manufacturer
CREATE INDEX devices_manufacturer_id_idx ON devices(manufacturer_id);

-- Filtrage par statut
CREATE INDEX devices_status_idx ON devices(status);

-- Déploiements récents
CREATE INDEX deployments_created_at_idx ON device_config_deployments(created_at DESC);

-- Déploiements par appareil
CREATE INDEX deployments_device_id_idx ON device_config_deployments(device_id);

-- Télémétrie par appareil et temps
CREATE INDEX telemetry_device_ts_idx ON device_telemetry(device_id, ts DESC);
```

### Optimisations futures

1. **Partitioning** de `device_telemetry` par date (si millions de lignes)
2. **Materialized views** pour stats temps réel
3. **BRIN indexes** sur timestamps pour télémétrie
4. **pg_cron** pour archivage automatique télémétrie >30j

---

## 🛠️ Triggers

### Auto-update `updated_at`

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_devices_updated_at
BEFORE UPDATE ON devices
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
```

### Auto-update `last_seen_at` sur connexion

```sql
-- Géré dans le broker MQTT (mqtt-broker/broker.js)
-- UPDATE devices SET last_seen_at = NOW() WHERE serial_number = ?
```

---

## 📝 Migrations

### Création initiale

Les migrations Supabase sont dans le dashboard:
- Dashboard → SQL Editor → New query

### Exemple de migration

```sql
-- Migration: Ajouter colonne firmware_version à devices
ALTER TABLE devices
ADD COLUMN firmware_version TEXT;

-- Populer avec version actuelle
UPDATE devices d
SET firmware_version = cv.version
FROM device_config_versions cv
WHERE d.current_config_version_id = cv.id;
```

---

## 🔍 Requêtes courantes

### Trouver appareils sans configuration
```sql
SELECT id, serial_number, name
FROM devices
WHERE current_config_version_id IS NULL;
```

### Trouver déploiements en échec
```sql
SELECT
  d.serial_number,
  cv.version,
  dcd.error_message,
  dcd.failed_at
FROM device_config_deployments dcd
JOIN devices d ON d.id = dcd.device_id
JOIN device_config_versions cv ON cv.id = dcd.config_version_id
WHERE dcd.status = 'failed'
ORDER BY dcd.failed_at DESC;
```

### Statistiques par fabricant
```sql
SELECT
  m.name,
  COUNT(DISTINCT d.id) AS total_devices,
  COUNT(DISTINCT d.id) FILTER (WHERE d.status = 'online') AS online_devices,
  COUNT(DISTINCT d.id) FILTER (WHERE d.current_config_version_id IS NOT NULL) AS with_config
FROM manufacturers m
LEFT JOIN devices d ON d.manufacturer_id = m.id
GROUP BY m.id, m.name;
```

---

*Pour l'architecture générale, voir [README-ARCHITECTURE.md](./README-ARCHITECTURE.md)*
*Pour l'historique des fonctionnalités, voir [README-FEATURES.md](./README-FEATURES.md)*
*Pour utiliser avec de vrais appareils, voir [README-MQTT-DEVICES.md](./README-MQTT-DEVICES.md)*
