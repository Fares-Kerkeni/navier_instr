# Architecture du Projet Legend'AIR

## 📋 Table des matières
1. [Vue d'ensemble](#vue-densemble)
2. [Structure des dossiers](#structure-des-dossiers)
3. [Architecture technique](#architecture-technique)
4. [Flux de données](#flux-de-données)

---

## 🏗️ Vue d'ensemble

Legend'AIR est une plateforme de gestion d'appareils IoT de prélèvement d'air. Le système permet de:
- Gérer des appareils connectés via MQTT
- Déployer des configurations firmware à distance
- Monitorer la télémétrie en temps réel
- Gérer plusieurs fabricants et leurs appareils

**Stack technique:**
- **Frontend:** Next.js 15 (App Router), React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend:** Next.js API Routes, Node.js
- **Base de données:** Supabase (PostgreSQL)
- **Protocole IoT:** MQTT (broker Aedes)
- **Authentification:** Supabase Auth
- **Stockage:** Supabase Storage

---

## 📁 Structure des dossiers

```
claude_code/
│
├── app/                              # Next.js App Router
│   ├── api/                          # API Routes (backend)
│   │   ├── auth/                     # Authentification
│   │   ├── config/                   # Gestion des configurations
│   │   │   ├── deploy/               # Déploiement de configs
│   │   │   ├── download/[versionId]/ # Téléchargement de fichiers .bin
│   │   │   ├── retry-pending/        # Retry des déploiements en échec
│   │   │   ├── send-mqtt/            # Envoi MQTT (API interne)
│   │   │   └── versions/             # CRUD versions de config
│   │   ├── devices/                  # Gestion des appareils
│   │   ├── manufacturers/            # Gestion des fabricants
│   │   └── telemetry/                # Données de télémétrie
│   │
│   ├── dashboard/                    # Pages du dashboard
│   │   ├── admin/                    # Interface administrateur
│   │   └── manufacturer/             # Interface fabricant
│   │       ├── configurations/       # Page gestion configs
│   │       ├── deployments/          # Historique déploiements
│   │       └── devices/              # Gestion appareils
│   │
│   ├── login/                        # Page de connexion
│   ├── layout.tsx                    # Layout principal (theme, auth)
│   └── page.tsx                      # Page d'accueil
│
├── components/                       # Composants React réutilisables
│   ├── ui/                           # Composants UI shadcn/ui
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── table.tsx
│   │   └── ...
│   │
│   ├── manufacturer/                 # Composants métier fabricant
│   │   ├── config-upload-form.tsx    # Upload fichiers .bin
│   │   ├── deployment-wizard.tsx     # Assistant déploiement
│   │   └── deployments-history.tsx   # Historique avec retry
│   │
│   └── admin/                        # Composants métier admin
│       └── ...
│
├── lib/                              # Bibliothèques et utilitaires
│   ├── supabase/                     # Configuration Supabase
│   │   ├── client.ts                 # Client côté navigateur
│   │   ├── server.ts                 # Client côté serveur (avec cookies)
│   │   └── middleware.ts             # Middleware auth Next.js
│   │
│   ├── mqtt/                         # Gestion MQTT
│   │   └── config-sender.ts          # Envoi configs via MQTT
│   │
│   ├── types/                        # Types TypeScript
│   │   └── config.types.ts           # Types pour configs et déploiements
│   │
│   └── context/                      # Contextes React
│       └── theme-context.tsx         # Gestion du thème (dark/light)
│
├── mqtt-broker/                      # Broker MQTT (serveur indépendant)
│   └── broker.js                     # Serveur Aedes MQTT
│       - Auto-provisioning appareils
│       - Gestion connexions/déconnexions
│       - Réception télémétrie
│       - Traitement réponses de config
│
├── public/                           # Assets publics (images, etc.)
│
├── .env.local                        # Variables d'environnement
│   - NEXT_PUBLIC_SUPABASE_URL
│   - NEXT_PUBLIC_SUPABASE_ANON_KEY
│   - SUPABASE_SERVICE_ROLE_KEY
│   - MQTT_BROKER_URL
│   - NEXT_PUBLIC_APP_URL
│
├── middleware.ts                     # Middleware Next.js (protection routes)
├── next.config.js                    # Configuration Next.js
├── package.json                      # Dépendances npm
└── tailwind.config.ts                # Configuration Tailwind CSS
```

---

## 🔧 Architecture technique

### 1. **Frontend (Next.js 15 + React)**

#### Pages principales
- **`/login`** : Authentification Supabase
- **`/dashboard/manufacturer`** : Vue fabricant (configs, appareils, déploiements)
- **`/dashboard/admin`** : Vue administrateur (tous les fabricants)

#### Composants clés
- **`ConfigUploadForm`** : Upload de fichiers `.bin` vers Supabase Storage
- **`DeploymentWizard`** : Interface de déploiement multi-appareils
- **`DeploymentsHistory`** : Tableau avec statuts et bouton "Renvoyer"

#### Gestion d'état
- **React Context** : Theme (dark/light mode)
- **React Hooks** : `useState`, `useEffect` pour données temps réel
- **Polling** : Rechargement auto toutes les 10s pour déploiements

---

### 2. **Backend (Next.js API Routes)**

#### API Routes structure

**Authentification**
```
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/user
```

**Configurations**
```
GET    /api/config/versions              # Liste versions de config
POST   /api/config/versions              # Créer nouvelle version
GET    /api/config/download/[versionId] # Télécharger fichier .bin
POST   /api/config/deploy                # Créer déploiement
GET    /api/config/deploy                # Historique déploiements
POST   /api/config/send-mqtt             # API interne (envoi MQTT)
POST   /api/config/retry-pending         # Retry déploiements pending
```

**Appareils**
```
GET    /api/devices                      # Liste appareils
POST   /api/devices                      # Créer appareil
GET    /api/devices/by-model             # Filtrer par modèle
```

**Télémétrie**
```
GET    /api/telemetry                    # Données télémétrie
```

#### Sécurité
- **Middleware** : Protection des routes authentifiées
- **RLS Bypass** : Utilisation de `SUPABASE_SERVICE_ROLE_KEY` pour contourner Row Level Security
- **Vérification d'accès** : Validation fabricant/admin sur chaque requête

---

### 3. **Broker MQTT (Node.js + Aedes)**

**Fichier:** `mqtt-broker/broker.js`

#### Fonctionnalités
1. **Auto-provisioning**
   - Création automatique d'appareils inconnus lors de la première connexion
   - Topic: `v1/devices/{serial}/connect`

2. **Gestion connexions**
   - Mise à jour statut `online`/`offline` en BDD
   - Tracking des clients connectés

3. **Réception télémétrie**
   - Topic: `v1/devices/{serial}/telemetry`
   - Stockage dans table `device_telemetry`

4. **Déploiement configs**
   - Envoi: `v1/devices/{serial}/config`
   - Réponse: `v1/devices/{serial}/config/response`
   - Gestion des statuts: `acknowledged`, `applied`, `failed`

#### Événements MQTT

```javascript
// Connexion appareil
aedes.on('client', (client) => {...})

// Déconnexion
aedes.on('clientDisconnect', (client) => {...})

// Message reçu
aedes.on('publish', async (packet, client) => {
  // Route selon topic: connect, telemetry, config/response
})
```

---

### 4. **Base de données (Supabase / PostgreSQL)**

#### Accès aux données
- **Client navigateur** : `createClient()` avec RLS actif
- **API Routes** : `createAdminClient()` avec Service Role Key (bypass RLS)
- **Storage** : URLs signées (1h de validité) pour téléchargement sécurisé

#### Tables principales (détails dans README-DATABASE.md)
- `profiles` : Utilisateurs (role: admin/manufacturer)
- `manufacturers` : Fabricants
- `devices` : Appareils IoT
- `device_config_versions` : Versions de firmware
- `device_config_deployments` : Déploiements (statuts)
- `device_telemetry` : Données de télémétrie

---

## 🔄 Flux de données

### 1. **Déploiement de configuration (workflow complet)**

```
┌─────────────────┐
│  1. Fabricant   │
│  Upload .bin    │
│  via UI         │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  2. API: POST /api/config/versions              │
│     - Upload vers Supabase Storage              │
│     - Création version dans device_config_vers  │
│     - Extraction metadata du fichier            │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  3. Fabricant sélectionne appareils + config    │
│     via DeploymentWizard                        │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  4. API: POST /api/config/deploy                │
│     - Créer device_config_deployments (pending) │
│     - Pour chaque appareil, appel async:        │
│       POST /api/config/send-mqtt                │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  5. API: POST /api/config/send-mqtt             │
│     - Génération URL signée (1h)                │
│     - Update statut → "sending"                 │
│     - Connexion broker MQTT                     │
│     - Publish sur v1/devices/{serial}/config    │
│     - Update statut → "sent"                    │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  6. Broker MQTT reçoit publish                  │
│     - Transmet message à l'appareil abonné      │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  7. Appareil IoT reçoit config                  │
│     Topic: v1/devices/{serial}/config           │
│     Payload: {deployment_id, file_url, ...}     │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  8. Appareil télécharge .bin depuis URL signée  │
│     (via HTTPS depuis Supabase Storage)         │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  9. Appareil envoie ACK                         │
│     Topic: v1/devices/{serial}/config/response  │
│     Payload: {deployment_id, status: "acknowledged"} │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  10. Broker MQTT reçoit ACK                     │
│      - handleConfigResponse()                   │
│      - Update deployment → "acknowledged"       │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  11. Appareil applique firmware                 │
│      - Flash firmware                           │
│      - Reboot                                   │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  12. Appareil confirme application              │
│      Topic: v1/devices/{serial}/config/response │
│      Payload: {deployment_id, status: "applied"}│
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  13. Broker MQTT met à jour BDD                 │
│      - Update deployment → "applied"            │
│      - Update device.current_config_version_id  │
└─────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│  14. UI affiche "Appliqué" ✅                   │
│      - Polling 10s refresh automatique          │
│      - Compteur "Avec configuration" +1         │
└─────────────────────────────────────────────────┘
```

### 2. **Connexion d'un appareil (auto-provisioning)**

```
Appareil IoT
     │
     │ MQTT Connect
     ▼
┌────────────────┐
│  Broker MQTT   │
│  Port 1883     │
└───────┬────────┘
        │
        │ Publish v1/devices/{serial}/connect
        ▼
┌────────────────────────────┐
│  Broker vérifie si appareil│
│  existe dans BDD           │
└───────┬────────────────────┘
        │
        ├─── Existe ────────────┐
        │                       │
        └─── N'existe pas       │
                │               │
                ▼               │
        ┌───────────────┐       │
        │ Auto-provision│       │
        │ Créer device  │       │
        │ dans BDD      │       │
        └───────┬───────┘       │
                │               │
                └───────┬───────┘
                        │
                        ▼
                ┌──────────────────┐
                │ Update status:   │
                │ online           │
                └────────┬─────────┘
                         │
                         ▼
                ┌──────────────────┐
                │ Envoi ACK sur    │
                │ v1/devices/      │
                │ {serial}/        │
                │ connect/ack      │
                └──────────────────┘
```

### 3. **Télémétrie temps réel**

```
Appareil IoT (toutes les X secondes)
     │
     │ Publish v1/devices/{serial}/telemetry
     │ {temperature, humidity, flow_rate, ...}
     ▼
┌────────────────┐
│  Broker MQTT   │
└───────┬────────┘
        │
        ▼
┌────────────────────────────┐
│  Insert device_telemetry   │
│  {device_id, ts, temp, ...}│
└────────────────────────────┘
```

---

## 🔐 Sécurité

### Authentification
- **Supabase Auth** avec sessions cookies
- **Middleware Next.js** protège toutes les routes `/dashboard/*`
- **Redirection** vers `/login` si non authentifié

### Autorisation
- **Role-based**: `admin` ou `manufacturer`
- **Manufacturer scope**: Accès limité à leurs propres appareils
- **Admin scope**: Accès global

### RLS (Row Level Security)
- **Activé** sur toutes les tables Supabase
- **Contourné** via Service Role Key dans les API routes
- **Validation manuelle** de l'accès utilisateur avant chaque opération

### MQTT
- **Pas d'authentification** actuellement (localhost uniquement)
- **Production**: Ajouter username/password ou certificats TLS

---

## 📦 Dépendances principales

```json
{
  "next": "15.5.6",
  "react": "^19.0.0",
  "typescript": "^5.0.0",
  "@supabase/supabase-js": "^2.x",
  "@supabase/ssr": "^0.x",
  "mqtt": "^5.x",
  "aedes": "^0.51.x",
  "tailwindcss": "^3.x",
  "shadcn/ui": "latest",
  "date-fns": "^2.x"
}
```

---

## 🚀 Commandes

```bash
# Développement
npm run dev              # Lance Next.js (port 3000) + Broker MQTT (1883)

# Production
npm run build            # Build Next.js
npm start                # Lance en production

# MQTT uniquement
npm run mqtt-broker      # Lance uniquement le broker MQTT
```

---

## 📝 Notes importantes

1. **Port 3000** : Next.js dev server
2. **Port 1883** : Broker MQTT (standard)
3. **Cache .next/** : À supprimer en cas de problème de compilation
4. **Service Role Key** : Ne JAMAIS exposer côté client
5. **URLs signées** : Expiration 1h (ajustable selon besoins)

---

## 🔄 Hot Reload / Fast Refresh

- **Frontend** : Hot reload automatique (Fast Refresh)
- **API Routes** : Recompilation auto sur modification
- **Broker MQTT** : Redémarrage manuel nécessaire (`Ctrl+C` puis `npm run mqtt-broker`)

---

*Pour plus de détails sur la base de données, voir [README-DATABASE.md](./README-DATABASE.md)*
*Pour l'historique des fonctionnalités, voir [README-FEATURES.md](./README-FEATURES.md)*
*Pour utiliser avec de vrais appareils, voir [README-MQTT-DEVICES.md](./README-MQTT-DEVICES.md)*
