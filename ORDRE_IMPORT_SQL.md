# 📋 Ordre d'Import des Fichiers SQL

**IMPORTANT** : Les fichiers doivent être importés **DANS CET ORDRE** dans Supabase SQL Editor.

---

## ✅ Étape 1 : Tables de Base IoT

### Fichier : `create_iot_data_schema.sql`

**Ce qu'il contient :**
- ✅ Types ENUM (alert_type, alert_severity, sampling_status, etc.)
- ✅ Table `device_telemetry` (données de télémétrie en temps réel)
- ✅ Table `device_alerts` (alertes critiques et non-critiques)
- ✅ Table `sampling_reports` (rapports d'échantillonnage NF X 43-050)
- ✅ Table `device_config` (configuration des limites d'alerte)
- ✅ Table `device_service_counters` (compteurs de maintenance)
- ✅ Table `device_error_logs` (logs d'erreurs)
- ✅ Fonctions `insert_device_telemetry()`, `insert_device_alert()`, `insert_sampling_report()`
- ✅ Politiques RLS pour toutes les tables

**Pourquoi en premier ?**
C'est la base de ton système IoT. Toutes les données de télémétrie, alertes et rapports passent par ces tables.

---

## ✅ Étape 2 : Alignement ThingsBoard (Device Management)

### Fichier : `align_devices_with_thingsboard.sql`

**Ce qu'il contient :**
- ✅ Colonnes additionnelles pour `devices` (device_data, additional_info, label, type, external_id)
- ✅ Table `device_profiles` (profils d'appareils avec config MQTT/HTTP/CoAP)
- ✅ Table `device_credentials` (authentification ACCESS_TOKEN, X509, MQTT_BASIC)
- ✅ Table `ota_packages` (packages firmware/software)
- ✅ Table `device_ota_updates` (historique des mises à jour OTA)
- ✅ Vue `device_info_view` (vue enrichie avec télémétrie et alertes)
- ✅ Fonctions de provisioning :
  - `generate_device_access_token()` - Générer un token unique
  - `provision_device()` - Provisionner un appareil avec credentials
  - `authenticate_device()` - Authentifier via token MQTT
  - `update_device_connectivity_status()` - Mise à jour auto du statut
- ✅ Profil par défaut "Appareil d'Échantillonnage par Défaut"
- ✅ Politiques RLS pour toutes les nouvelles tables
- ✅ Indexes de performance

**Pourquoi en deuxième ?**
Ajoute le système de gestion des appareils inspiré de ThingsBoard (authentification MQTT, provisioning, OTA).

---

## ✅ Étape 3 : Fonctionnalités Avancées

### Fichier : `enhance_iot_schema.sql`

**Ce qu'il contient :**
- ✅ 17 nouvelles tables pour fonctionnalités avancées :
  - `device_lifecycle_events` - Historique connexions/déconnexions
  - `device_detailed_errors` - Erreurs avec stack traces
  - `device_statistics` - Statistiques agrégées par période
  - `device_attributes` - Métadonnées flexibles (CLIENT_SIDE, SERVER_SIDE, SHARED)
  - `device_rpc_commands` - Commandes RPC pour contrôle à distance
  - `device_relations` - Relations entre appareils
  - `device_notifications` - Notifications utilisateur
  - `device_message_queue` - File d'attente MQTT avec priorités
  - Et plus encore...
- ✅ Fonctions utilitaires :
  - `cleanup_old_telemetry()` - Nettoyer les anciennes données
  - `get_device_stats()` - Statistiques sur une période
  - `get_device_health_status()` - État de santé complet d'un appareil
- ✅ Triggers automatiques
- ✅ Politiques RLS pour toutes les tables
- ✅ Indexes de performance

**Pourquoi en dernier ?**
Ces fonctionnalités avancées complètent la base et le système de gestion des appareils.

---

## 🚀 Instructions d'Import

### 1️⃣ Ouvrir Supabase SQL Editor
- Va sur https://supabase.com
- Sélectionne ton projet
- Clique sur **SQL Editor** dans le menu de gauche

### 2️⃣ Importer `create_iot_data_schema.sql`
```sql
-- Copie-colle le contenu complet de create_iot_data_schema.sql
-- Clique sur "Run" (ou Ctrl+Enter)
-- Attends que l'exécution se termine ✅
```

### 3️⃣ Importer `align_devices_with_thingsboard.sql`
```sql
-- Copie-colle le contenu complet de align_devices_with_thingsboard.sql
-- Clique sur "Run" (ou Ctrl+Enter)
-- Attends que l'exécution se termine ✅
```

### 4️⃣ Importer `enhance_iot_schema.sql`
```sql
-- Copie-colle le contenu complet de enhance_iot_schema.sql
-- Clique sur "Run" (ou Ctrl+Enter)
-- Attends que l'exécution se termine ✅
```

---

## ✅ Vérification Post-Import

Après avoir importé les 3 fichiers, exécute cette requête pour vérifier :

```sql
-- Liste toutes les nouvelles tables créées
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'device_telemetry',
    'device_alerts',
    'sampling_reports',
    'device_config',
    'device_service_counters',
    'device_error_logs',
    'device_profiles',
    'device_credentials',
    'ota_packages',
    'device_ota_updates',
    'device_lifecycle_events',
    'device_detailed_errors',
    'device_statistics',
    'device_attributes',
    'device_rpc_commands',
    'device_relations',
    'device_notifications',
    'device_message_queue'
  )
ORDER BY table_name;
```

Tu devrais voir **18 tables** au total.

---

## 📊 Résumé des Tables Créées

| Fichier | Tables Créées | Total |
|---------|---------------|-------|
| `create_iot_data_schema.sql` | device_telemetry, device_alerts, sampling_reports, device_config, device_service_counters, device_error_logs | **6 tables** |
| `align_devices_with_thingsboard.sql` | device_profiles, device_credentials, ota_packages, device_ota_updates | **4 tables** |
| `enhance_iot_schema.sql` | device_lifecycle_events, device_detailed_errors, device_statistics, device_attributes, device_rpc_commands, device_relations, device_notifications, device_message_queue + 8 autres | **17 tables** |
| **TOTAL** | | **27 tables** |

---

## ⚠️ En Cas d'Erreur

Si tu as une erreur du type "relation already exists", c'est que tu as déjà importé une partie des fichiers. Voici comment résoudre :

### Option 1 : Supprimer les tables existantes
```sql
-- ATTENTION : Cela supprime toutes les données !
DROP TABLE IF EXISTS device_message_queue CASCADE;
DROP TABLE IF EXISTS device_notifications CASCADE;
DROP TABLE IF EXISTS device_relations CASCADE;
DROP TABLE IF EXISTS device_rpc_commands CASCADE;
DROP TABLE IF EXISTS device_attributes CASCADE;
DROP TABLE IF EXISTS device_statistics CASCADE;
DROP TABLE IF EXISTS device_detailed_errors CASCADE;
DROP TABLE IF EXISTS device_lifecycle_events CASCADE;
DROP TABLE IF EXISTS device_ota_updates CASCADE;
DROP TABLE IF EXISTS ota_packages CASCADE;
DROP TABLE IF EXISTS device_credentials CASCADE;
DROP TABLE IF EXISTS device_profiles CASCADE;
DROP TABLE IF EXISTS device_error_logs CASCADE;
DROP TABLE IF EXISTS device_service_counters CASCADE;
DROP TABLE IF EXISTS device_config CASCADE;
DROP TABLE IF EXISTS sampling_reports CASCADE;
DROP TABLE IF EXISTS device_alerts CASCADE;
DROP TABLE IF EXISTS device_telemetry CASCADE;

-- Supprimer les types ENUM
DROP TYPE IF EXISTS alert_type CASCADE;
DROP TYPE IF EXISTS alert_severity CASCADE;
DROP TYPE IF EXISTS sampling_status CASCADE;
DROP TYPE IF EXISTS strategy_type CASCADE;
DROP TYPE IF EXISTS location_type CASCADE;
DROP TYPE IF EXISTS purpose_type CASCADE;
DROP TYPE IF EXISTS asbestos_source CASCADE;

-- Puis réimporter dans l'ordre
```

### Option 2 : Modifier les fichiers pour ajouter `IF NOT EXISTS`
Les fichiers utilisent déjà `CREATE TABLE IF NOT EXISTS`, donc normalement pas de problème.

---

## 🎯 Prochaines Étapes

Après l'import réussi, tu pourras :

1. ✅ Provisionner un appareil :
   ```sql
   SELECT * FROM provision_device('SERIAL-001', 'Mon Appareil');
   ```

2. ✅ Authentifier un appareil MQTT :
   ```sql
   SELECT * FROM authenticate_device('le_token_généré');
   ```

3. ✅ Insérer de la télémétrie :
   ```sql
   SELECT * FROM insert_device_telemetry(
     'SERIAL-001',
     '{"ts": 1697456789000, "temp": 22.5, "hum": 65, "pres": 1013.25}'::jsonb
   );
   ```

4. ✅ Obtenir l'état de santé d'un appareil :
   ```sql
   SELECT * FROM get_device_health_status('device_uuid_here');
   ```

---

**Bon import ! 🚀**
