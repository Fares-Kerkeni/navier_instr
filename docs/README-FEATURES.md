# README - Fonctionnalités Implémentées

## Vue d'Ensemble

Ce document liste toutes les fonctionnalités développées dans le projet, l'historique d'implémentation, et l'état actuel du système.

---

## Table des Matières

1. [Historique de Développement](#historique-de-développement)
2. [Fonctionnalités Backend](#fonctionnalités-backend)
3. [Fonctionnalités Frontend](#fonctionnalités-frontend)
4. [Intégration MQTT](#intégration-mqtt)
5. [Sécurité et Authentification](#sécurité-et-authentification)
6. [Tests et Simulation](#tests-et-simulation)
7. [État Actuel du Système](#état-actuel-du-système)

---

## Historique de Développement

### Phase 1 : Infrastructure de Base

**Objectif** : Mettre en place l'infrastructure Next.js et Supabase

- ✅ Configuration Next.js 15 avec App Router
- ✅ Intégration Supabase (authentication, database, storage)
- ✅ Configuration TypeScript avec types stricts
- ✅ Mise en place Tailwind CSS + shadcn/ui
- ✅ Structure de dossiers modulaire

**Technologies** :
- Next.js 15.1.0
- React 19.0.0
- Supabase (auth, database, storage)
- TypeScript 5.x
- Tailwind CSS

### Phase 2 : Authentification et Profils

**Objectif** : Système d'authentification multi-rôles

- ✅ Système de login/logout avec Supabase Auth
- ✅ Gestion des profils utilisateurs (admin, manufacturer, client)
- ✅ Middleware de protection des routes
- ✅ Redirection automatique selon le rôle
- ✅ Session persistante avec cookies

**Fichiers Créés** :
- `/app/(auth)/login/page.tsx` - Page de connexion
- `/lib/supabase/server.ts` - Client Supabase serveur
- `/lib/supabase/middleware.ts` - Middleware d'authentification
- `/middleware.ts` - Configuration middleware Next.js

### Phase 3 : Base de Données

**Objectif** : Schéma complet pour gestion IoT multi-fabricant

- ✅ Table `profiles` - Profils utilisateurs avec rôles
- ✅ Table `manufacturers` - Fabricants d'appareils
- ✅ Table `user_manufacturers` - Relation users ↔ manufacturers
- ✅ Table `devices` - Appareils IoT avec télémétrie
- ✅ Table `device_config_versions` - Versions de configuration (.bin)
- ✅ Table `device_config_deployments` - Déploiements avec statuts
- ✅ Table `deployment_history` - Historique complet
- ✅ Row Level Security (RLS) sur toutes les tables
- ✅ Storage bucket `device-configs` pour fichiers .bin

**Migrations** :
- Migration initiale des 7 tables principales
- Index sur colonnes clés (serial_number, status, timestamps)
- Politiques RLS par rôle (admin, manufacturer)

### Phase 4 : Gestion des Fabricants

**Objectif** : CRUD complet pour les fabricants

- ✅ Liste des fabricants avec pagination
- ✅ Création de nouveaux fabricants
- ✅ Édition des informations fabricant
- ✅ Suppression avec confirmation
- ✅ Recherche et filtrage
- ✅ Association users ↔ manufacturers

**Fichiers** :
- `/app/(dashboard)/admin/manufacturers/page.tsx` - UI liste
- `/app/api/manufacturers/route.ts` - API CRUD
- `/components/admin/manufacturers-list.tsx` - Composant liste
- `/components/admin/manufacturer-form.tsx` - Formulaire création/édition

### Phase 5 : Gestion des Appareils

**Objectif** : Interface complète de gestion d'appareils IoT

- ✅ Liste des appareils avec statut (online/offline)
- ✅ Affichage de la télémétrie en temps réel
- ✅ Indication de la version de configuration actuelle
- ✅ Recherche par numéro de série
- ✅ Filtrage par fabricant
- ✅ Création manuelle d'appareils
- ✅ Édition des informations appareil
- ✅ Vue détaillée avec historique

**Fichiers** :
- `/app/(dashboard)/admin/devices/page.tsx`
- `/app/(dashboard)/manufacturer/devices/page.tsx`
- `/app/api/devices/route.ts`
- `/components/admin/devices-list.tsx`
- `/components/manufacturer/devices-list.tsx`

**Données Affichées** :
- Numéro de série unique
- Fabricant associé
- Statut de connexion (avec last_seen)
- Version de configuration actuelle
- Télémétrie (température, humidité, etc.)
- Timestamps de création et mise à jour

### Phase 6 : Gestion des Configurations

**Objectif** : Upload et versioning des firmwares

- ✅ Upload de fichiers .bin via Supabase Storage
- ✅ Versioning automatique (1.0.0, 1.0.1, etc.)
- ✅ Calcul de hash SHA-256 pour intégrité
- ✅ Métadonnées configurables (JSON)
- ✅ Liste des versions avec taille et date
- ✅ Téléchargement de configurations
- ✅ Preview des métadonnées
- ✅ Validation du format de fichier

**Fichiers** :
- `/app/api/config/versions/route.ts` - CRUD versions
- `/app/api/config/upload/route.ts` - Upload fichiers
- `/app/api/config/download/[versionId]/route.ts` - Download avec signed URL
- `/components/manufacturer/config-upload.tsx` - UI upload
- `/components/manufacturer/config-versions-list.tsx` - Liste versions

**Stockage** :
- Bucket Supabase : `device-configs`
- Chemin : `{manufacturer_id}/{version}/{filename}.bin`
- Signed URLs avec expiration 1 heure

### Phase 7 : Système de Déploiement

**Objectif** : Déployer configurations vers appareils via MQTT

- ✅ Assistant de déploiement (wizard)
- ✅ Sélection de fabricant
- ✅ Sélection de version de configuration
- ✅ Recherche d'appareils en temps réel
- ✅ Déploiement vers appareil unique
- ✅ Déploiement batch (plusieurs appareils)
- ✅ Statuts de déploiement détaillés :
  - `pending` - En attente d'envoi
  - `sending` - Envoi en cours
  - `sent` - Envoyé au broker MQTT
  - `acknowledged` - Reçu par l'appareil
  - `applied` - Configuration appliquée
  - `failed` - Échec avec message d'erreur
- ✅ Retry automatique pour déploiements échoués
- ✅ Bouton retry manuel dans l'UI

**Fichiers** :
- `/app/(dashboard)/manufacturer/deploy/page.tsx` - Wizard
- `/app/api/config/deploy/route.ts` - API déploiement
- `/app/api/config/retry-pending/route.ts` - Retry échoués
- `/components/manufacturer/deployment-wizard.tsx` - UI wizard
- `/components/manufacturer/deployments-history.tsx` - Historique

**Workflow** :
1. Utilisateur sélectionne fabricant + version config
2. Recherche et sélectionne appareil(s)
3. Click "Déployer" → Création entrées `device_config_deployments`
4. API appelle `/api/config/send-mqtt` en arrière-plan
5. MQTT broker publie sur topic `v1/devices/{serial}/config`
6. Appareil télécharge .bin via signed URL
7. Appareil répond sur `v1/devices/{serial}/config/response`
8. Broker met à jour statut en base de données
9. UI affiche statut en temps réel

### Phase 8 : Broker MQTT Custom

**Objectif** : Broker MQTT intégré avec base de données

- ✅ Broker Aedes sur port 1883
- ✅ Gestion des connexions appareils
- ✅ Authentification par serial_number
- ✅ Mise à jour `last_seen` à chaque connexion
- ✅ Publication configurations vers appareils
- ✅ Réception des réponses de déploiement
- ✅ Mise à jour automatique des statuts en BDD
- ✅ Logs détaillés de tous les événements
- ✅ Gestion télémétrie temps réel

**Fichier** :
- `/mqtt-broker/broker.js`

**Topics MQTT** :
- `v1/devices/{serial}/connect` - Connexion appareil
- `v1/devices/{serial}/telemetry` - Données télémétrie
- `v1/devices/{serial}/config` - Configuration à appliquer
- `v1/devices/{serial}/config/response` - Réponse de l'appareil

**Payload Config** :
```json
{
  "deployment_id": "uuid",
  "config_version_id": "uuid",
  "version": "1.0.0",
  "file_url": "https://signed-url",
  "file_hash": "sha256-hash",
  "file_size": 123456,
  "metadata": {}
}
```

**Payload Response** :
```json
{
  "deployment_id": "uuid",
  "status": "acknowledged|applied|failed",
  "error": "error message if failed",
  "details": {}
}
```

### Phase 9 : API Send-MQTT Dédiée

**Objectif** : Route API robuste pour envoi MQTT synchrone

**Problème Résolu** :
- Les appels asynchrones à `deployConfiguration()` échouaient silencieusement
- Pas de logs d'erreur ni mise à jour de statut
- Impossible de déboguer les échecs

**Solution** :
- ✅ Route dédiée `/api/config/send-mqtt`
- ✅ Exécution synchrone avec Promise
- ✅ Logs détaillés à chaque étape
- ✅ Gestion d'erreur complète
- ✅ Mise à jour statut `failed` en cas d'échec
- ✅ Timeout de 10 secondes
- ✅ Utilisation de Service Role Key pour bypass RLS

**Fichier** :
- `/app/api/config/send-mqtt/route.ts`

**Avantages** :
- Traçabilité complète des erreurs
- Retry possible sur échecs
- Pas de requête bloquante (appel fetch asynchrone)
- Isolation de la logique MQTT

### Phase 10 : Corrections Critiques

#### Problème 1 : Middleware bloquant API interne

**Symptôme** : `SyntaxError: Unexpected token '<', '<!DOCTYPE '... is not valid JSON`

**Cause** : `/api/config/send-mqtt` redirigé vers `/login` car pas de cookie auth

**Fix** :
- ✅ Exclusion route dans middleware : `!request.nextUrl.pathname.startsWith('/api/config/send-mqtt')`

**Fichier** :
- `/lib/supabase/middleware.ts`

#### Problème 2 : Serial Number Case Mismatch

**Symptôme** : Simulator ne reçoit pas les configs

**Cause** : BDD = "test" (lowercase), Simulator = "TEST" (uppercase)

**Fix** :
- ✅ Changé `DEVICE_SERIAL_NUMBER = 'test'` dans simulator

**Fichier** :
- `/test-device-simulator.js`

#### Problème 3 : Download API 404

**Symptôme** : `{"error":"Version de configuration introuvable"}`

**Causes** :
1. Next.js 15 requiert `await params` dans routes dynamiques
2. RLS bloque l'accès même avec user authentifié

**Fix** :
- ✅ Type params changé en `Promise<{ versionId: string }>`
- ✅ Ajout `const { versionId } = await params`
- ✅ Utilisation `supabaseAdmin` pour toutes les requêtes BDD

**Fichier** :
- `/app/api/config/download/[versionId]/route.ts`

#### Problème 4 : RLS bloquant accès légitime

**Symptôme** : Erreurs 403 même pour utilisateurs autorisés

**Cause** : Politiques RLS trop restrictives

**Solution Globale** :
- ✅ Utilisation systématique de `createAdminClient()` avec `SUPABASE_SERVICE_ROLE_KEY`
- ✅ Vérifications d'accès manuelles dans le code API
- ✅ Bypass RLS pour opérations système (MQTT, déploiement)

**Fichiers Modifiés** :
- Tous les fichiers dans `/app/api/config/`
- `/mqtt-broker/broker.js`

### Phase 11 : Tests et Simulation

**Objectif** : Outils de test pour développement

- ✅ Simulateur d'appareil complet
- ✅ Script de test déploiement
- ✅ Script de test connectivité MQTT
- ✅ Logs détaillés pour debugging

**Fichiers** :
- `/test-device-simulator.js` - Simule un appareil IoT complet
- `/test-deploy-config.mjs` - Test API de déploiement
- `/test-mqtt-connection.mjs` - Test connectivité broker

**Capacités du Simulateur** :
- Connexion au broker MQTT
- Envoi télémétrie périodique
- Réception configs sur topic dédié
- Téléchargement fichiers .bin via signed URL
- Simulation de délai d'application
- Envoi réponse success/failure
- Gestion erreurs réseau

---

## Fonctionnalités Backend

### API Routes Implémentées

#### Authentification
- `GET /api/auth/user` - Récupérer user courant
- `POST /api/auth/logout` - Déconnexion

#### Fabricants
- `GET /api/manufacturers` - Liste fabricants (avec pagination)
- `POST /api/manufacturers` - Créer fabricant
- `PUT /api/manufacturers/[id]` - Modifier fabricant
- `DELETE /api/manufacturers/[id]` - Supprimer fabricant

#### Appareils
- `GET /api/devices` - Liste appareils (filtres par manufacturer)
- `POST /api/devices` - Créer appareil
- `PUT /api/devices/[id]` - Modifier appareil
- `DELETE /api/devices/[id]` - Supprimer appareil
- `GET /api/devices/[id]/telemetry` - Télémétrie récente

#### Configurations
- `GET /api/config/versions` - Liste versions (par manufacturer)
- `POST /api/config/upload` - Upload nouveau .bin
- `GET /api/config/download/[versionId]` - Télécharger .bin (signed URL)
- `DELETE /api/config/versions/[id]` - Supprimer version

#### Déploiements
- `POST /api/config/deploy` - Déployer config vers appareil(s)
- `GET /api/config/deployments` - Historique déploiements
- `POST /api/config/retry-pending` - Retry déploiements échoués
- `POST /api/config/send-mqtt` - API interne envoi MQTT

### Base de Données

**7 Tables Principales** :
1. `profiles` - Utilisateurs et rôles
2. `manufacturers` - Fabricants
3. `user_manufacturers` - Association users ↔ manufacturers
4. `devices` - Appareils IoT
5. `device_config_versions` - Versions firmware
6. `device_config_deployments` - Déploiements en cours
7. `deployment_history` - Historique complet

**Politiques RLS** :
- Admin : accès complet à toutes les tables
- Manufacturer : accès uniquement à ses propres données
- Isolation stricte entre fabricants

**Storage** :
- Bucket `device-configs` - Fichiers .bin
- Politiques : upload manufacturer uniquement
- Download : signed URLs temporaires (1h)

### MQTT Broker

**Port** : 1883

**Authentification** :
- Username = serial_number de l'appareil
- Password = (optionnel en dev, requis en prod)

**Events Gérés** :
- `connect` - Mise à jour `last_seen`, création appareil si inexistant
- `publish` - Routage par topic (config, telemetry, response)
- `disconnect` - Logs de déconnexion

**Intégration BDD** :
- Mise à jour temps réel des appareils
- Update statuts déploiements
- Stockage télémétrie (si activé)

---

## Fonctionnalités Frontend

### Pages Implémentées

#### Admin (`/admin/...`)
- `/admin/dashboard` - Dashboard admin
- `/admin/manufacturers` - Gestion fabricants
- `/admin/devices` - Vue globale appareils
- `/admin/users` - Gestion utilisateurs (à implémenter)

#### Manufacturer (`/manufacturer/...`)
- `/manufacturer/dashboard` - Dashboard fabricant
- `/manufacturer/devices` - Ses appareils uniquement
- `/manufacturer/configs` - Ses versions configs
- `/manufacturer/deploy` - Assistant déploiement
- `/manufacturer/deployments` - Historique déploiements

### Composants UI

**shadcn/ui Components** :
- Button, Input, Select, Dialog
- Table, Card, Badge, Alert
- Form, Label, Textarea
- Tabs, Separator, ScrollArea

**Composants Custom** :
- `DevicesList` - Liste appareils avec statuts
- `ManufacturerForm` - Formulaire CRUD fabricant
- `ConfigUpload` - Upload .bin avec progress
- `ConfigVersionsList` - Versions avec actions
- `DeploymentWizard` - Assistant déploiement multi-étapes
- `DeploymentsHistory` - Historique avec retry
- `StatusBadge` - Badge coloré selon statut

### Fonctionnalités UI

- ✅ Thème dark/light (Tailwind)
- ✅ Responsive design (mobile-first)
- ✅ Loading states et spinners
- ✅ Error boundaries
- ✅ Toast notifications
- ✅ Modales de confirmation
- ✅ Pagination côté serveur
- ✅ Recherche en temps réel
- ✅ Filtres multiples
- ✅ Tri des colonnes

---

## Intégration MQTT

### Architecture

```
┌─────────────┐      ┌──────────────┐      ┌──────────┐
│   Next.js   │─────▶│ MQTT Broker  │◀─────│  Device  │
│  API Route  │      │   (Aedes)    │      │   IoT    │
└─────────────┘      └──────────────┘      └──────────┘
       │                     │                    │
       │                     │                    │
       ▼                     ▼                    ▼
┌──────────────────────────────────────────────────────┐
│                 Supabase PostgreSQL                  │
│  - device_config_deployments (statuts)               │
│  - devices (last_seen, current_config_version_id)    │
└──────────────────────────────────────────────────────┘
```

### Flow Complet de Déploiement

1. **User Action** : Click "Déployer" dans l'UI
2. **API Deploy** : `POST /api/config/deploy`
   - Crée entrée(s) `device_config_deployments` (status = pending)
   - Appelle `/api/config/send-mqtt` en fetch async
3. **API Send-MQTT** : `POST /api/config/send-mqtt`
   - Récupère deployment, device, config_version
   - Génère signed URL pour .bin
   - Update status → `sending`
   - Connecte au broker MQTT
   - Publie payload sur `v1/devices/{serial}/config`
   - Update status → `sent`
4. **Device** : Écoute sur `v1/devices/{serial}/config`
   - Reçoit payload JSON
   - Télécharge .bin via `file_url`
   - Vérifie hash SHA-256
   - Applique firmware
   - Publie réponse sur `v1/devices/{serial}/config/response`
5. **Broker** : Reçoit response
   - Parse payload
   - Appelle `handleConfigResponse(deployment_id, status)`
   - Update `device_config_deployments` :
     - status = `acknowledged` | `applied` | `failed`
     - timestamps appropriés
   - Si `applied` : update `devices.current_config_version_id`
6. **UI** : Affiche statut mis à jour en temps réel

### Topics MQTT Détaillés

| Topic | Direction | QoS | Description |
|-------|-----------|-----|-------------|
| `v1/devices/{serial}/connect` | Device → Broker | 0 | Announce connexion |
| `v1/devices/{serial}/telemetry` | Device → Broker | 0 | Données capteurs |
| `v1/devices/{serial}/config` | Broker → Device | 1 | Config à appliquer |
| `v1/devices/{serial}/config/response` | Device → Broker | 1 | Réponse déploiement |

### Format Payloads

**Config** (`v1/devices/{serial}/config`) :
```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "config_version_id": "660e8400-e29b-41d4-a716-446655440000",
  "version": "1.2.3",
  "file_url": "https://supabase.co/storage/v1/object/sign/...",
  "file_hash": "a3f5b9c2...",
  "file_size": 524288,
  "metadata": {
    "description": "Firmware update with bug fixes",
    "changelog": "Fixed temperature sensor issue"
  }
}
```

**Response** (`v1/devices/{serial}/config/response`) :
```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "applied",
  "applied_at": "2025-01-15T10:30:00Z",
  "details": {
    "download_time_ms": 2340,
    "apply_time_ms": 1200,
    "previous_version": "1.2.2"
  }
}
```

**Error Response** :
```json
{
  "deployment_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "failed",
  "error": "Hash mismatch: expected a3f5b9c2, got b4g6c0d3",
  "details": {
    "download_time_ms": 2340,
    "file_size_received": 524000
  }
}
```

---

## Sécurité et Authentification

### Authentification Utilisateurs

- **Provider** : Supabase Auth
- **Méthode** : Email + Password
- **Session** : Cookie HTTP-only
- **Durée** : Configurable (défaut 1 semaine)

### Rôles

1. **Admin** :
   - Accès complet à toutes les ressources
   - Gestion fabricants
   - Vue globale appareils
   - Gestion utilisateurs

2. **Manufacturer** :
   - Accès uniquement à ses propres données
   - Gestion de ses appareils
   - Upload de configurations
   - Déploiement vers ses appareils

3. **Client** (futur) :
   - Vue lecture seule de ses appareils
   - Accès tableau de bord personnalisé

### Row Level Security (RLS)

**Principe** : Chaque table a des politiques qui filtrent automatiquement les données selon le user

**Exemples** :

```sql
-- Manufacturers : admin peut tout, manufacturer voit seulement les siens
CREATE POLICY "Admin can view all manufacturers"
ON manufacturers FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Manufacturers can view their own"
ON manufacturers FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_manufacturers
    WHERE user_manufacturers.manufacturer_id = manufacturers.id
    AND user_manufacturers.user_id = auth.uid()
  )
);
```

### Service Role Key

**Usage** : API routes et MQTT broker utilisent `SUPABASE_SERVICE_ROLE_KEY`

**Pourquoi** :
- Bypass RLS pour opérations système
- Accès complet en lecture/écriture
- Vérifications d'accès manuelles dans le code

**Sécurité** :
- ⚠️ Clé stockée uniquement côté serveur
- ⚠️ Jamais exposée au client
- ⚠️ Variables d'environnement `.env.local`
- ⚠️ `.env.local` dans `.gitignore`

### MQTT Authentication

**Dev** :
- Username = serial_number
- Password = (optionnel)

**Production** (recommandé) :
- Username = serial_number
- Password = token JWT signé
- Expiration token configurable
- Révocation possible en BDD

### Signed URLs

**Usage** : Téléchargement fichiers .bin

**Avantages** :
- ✅ URL temporaire (1h)
- ✅ Pas besoin d'auth sur l'URL
- ✅ Révocation automatique après expiration
- ✅ Logs d'accès dans Supabase

**Génération** :
```typescript
const { data } = await supabaseAdmin.storage
  .from('device-configs')
  .createSignedUrl(file_path, 3600) // 3600s = 1h
```

---

## Tests et Simulation

### Test Device Simulator

**Fichier** : `/test-device-simulator.js`

**Commande** :
```bash
node test-device-simulator.js
```

**Fonctionnalités** :
- ✅ Connexion MQTT avec serial number "test"
- ✅ Envoi télémétrie toutes les 10 secondes
- ✅ Écoute configs sur `v1/devices/test/config`
- ✅ Téléchargement .bin via signed URL
- ✅ Vérification hash (simulé)
- ✅ Envoi réponse `acknowledged` puis `applied`
- ✅ Simulation délai d'application (5 secondes)
- ✅ Logs colorés pour debugging

**Output Exemple** :
```
🚀 Connecting to MQTT broker at mqtt://localhost:1883...
✅ Connected successfully
📡 Publishing telemetry...
📩 Configuration reçue:
   Deployment ID: 550e8400-e29b-41d4-a716-446655440000
   Version: 1.0.0
   File size: 524288 bytes
🔄 Downloading configuration file...
✅ File downloaded successfully
✅ Hash verified
📤 Sending 'acknowledged' status...
⏳ Applying configuration (simulated delay)...
✅ Configuration applied successfully
📤 Sending 'applied' status...
```

### Test Deploy Config

**Fichier** : `/test-deploy-config.mjs`

**Utilisation** :
```bash
node test-deploy-config.mjs
```

**Fonctionnalités** :
- Appelle API `/api/config/deploy`
- Simule déploiement vers appareil "test"
- Affiche réponse API

### Test MQTT Connection

**Fichier** : `/test-mqtt-connection.mjs`

**Utilisation** :
```bash
node test-mqtt-connection.mjs
```

**Fonctionnalités** :
- Teste connectivité broker
- Publie message de test
- S'abonne à topic
- Vérifie réception

---

## État Actuel du Système

### ✅ Fonctionnel

1. **Authentification** : Login/logout complet
2. **Gestion Fabricants** : CRUD complet (admin)
3. **Gestion Appareils** : CRUD complet (admin + manufacturer)
4. **Upload Configurations** : Upload .bin avec versioning
5. **Téléchargement Configurations** : Signed URLs fonctionnelles
6. **Déploiement** : Wizard complet avec sélection multi-appareils
7. **MQTT Broker** : Broker Aedes stable sur port 1883
8. **Envoi MQTT** : Route dédiée `/api/config/send-mqtt` robuste
9. **Statuts Déploiement** : Flow complet pending → applied
10. **Retry Déploiements** : Bouton retry + API fonctionnelle
11. **Mise à Jour BDD** : `current_config_version_id` mis à jour
12. **Simulateur** : Test complet du workflow

### 🔄 En Cours

1. **Gestion Utilisateurs** : Interface admin pour CRUD users
2. **Télémétrie** : Affichage graphiques temps réel
3. **Notifications** : Alertes push sur événements
4. **Statistiques** : Dashboard avec métriques

### 📋 À Faire

1. **MQTT TLS** : Sécurisation connexions MQTT (wss://)
2. **JWT Auth MQTT** : Token-based auth pour devices
3. **Webhooks** : Notifications HTTP sur événements
4. **Rollback** : Revenir à version précédente
5. **Scheduling** : Déploiements programmés
6. **Groupes Appareils** : Déploiement par groupe
7. **Multi-Tenant** : Isolation complète entre manufacturers
8. **Audit Logs** : Traçabilité complète des actions
9. **Rate Limiting** : Protection API contre abus
10. **Documentation API** : Swagger/OpenAPI

---

## Commandes Utiles

### Développement

```bash
# Démarrer Next.js
npm run dev

# Démarrer MQTT broker
node mqtt-broker/broker.js

# Démarrer simulateur appareil
node test-device-simulator.js

# Build production
npm run build
npm start
```

### Tests

```bash
# Test déploiement
node test-deploy-config.mjs

# Test MQTT
node test-mqtt-connection.mjs

# Logs broker en temps réel
node mqtt-broker/broker.js | grep "📥\|📤\|✅\|❌"
```

### Database

```bash
# Migrations Supabase
npx supabase migration new <nom>
npx supabase db push

# Reset database (dev)
npx supabase db reset
```

---

## Variables d'Environnement Requises

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# MQTT
MQTT_BROKER_URL=mqtt://localhost:1883

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Métriques du Projet

- **Lignes de Code** : ~15,000+
- **Fichiers TypeScript/JavaScript** : ~80
- **Composants React** : ~35
- **API Routes** : 15
- **Tables Database** : 7
- **Storage Buckets** : 1
- **Topics MQTT** : 4
- **Scripts de Test** : 3
- **Documentation** : 5 README

---

## Support et Contact

Pour toute question sur l'implémentation ou l'utilisation du système, consultez :

- [README-ARCHITECTURE.md](./README-ARCHITECTURE.md) - Architecture détaillée
- [README-DATABASE.md](./README-DATABASE.md) - Schéma base de données
- [README-MQTT-DEVICES.md](./README-MQTT-DEVICES.md) - Intégration appareils réels
- [README-TESTS.md](./README-TESTS.md) - Guide des tests
