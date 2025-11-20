# Cloud Code - Plateforme IoT de Gestion d'Appareils

Système complet de gestion, supervision et mise à jour d'appareils IoT à distance via MQTT.

## Documentation

Toute la documentation du projet est organisée dans le dossier [docs/](docs/) :

### Documentation Principale

1. **[Architecture du Projet](docs/README-ARCHITECTURE.md)**
   - Structure complète des dossiers
   - Architecture frontend (Next.js 15) et backend (Supabase)
   - Fonctionnement du broker MQTT (Aedes)
   - Workflow de déploiement de configurations
   - Sécurité et dépendances

2. **[Base de Données](docs/README-DATABASE.md)**
   - Schéma complet des 7 tables principales
   - Diagramme ERD des relations
   - Politiques Row Level Security (RLS)
   - Structure Supabase Storage
   - Requêtes SQL courantes et migrations

3. **[Fonctionnalités Implémentées](docs/README-FEATURES.md)**
   - Historique de développement (11 phases)
   - Liste complète des fonctionnalités
   - API routes implémentées
   - État actuel du système
   - Métriques du projet

4. **[Intégration MQTT avec Appareils Réels](docs/README-MQTT-DEVICES.md)**
   - Guide complet d'implémentation firmware
   - Code ESP32, Arduino, Raspberry Pi
   - Topics et payloads MQTT
   - Authentification et sécurité
   - Gestion d'erreurs et debugging

5. **[Tests et Simulateur](docs/README-TESTS.md)**
   - Documentation du simulateur d'appareil
   - Scripts de test (deploy, connexion MQTT)
   - Scénarios de test détaillés
   - Tests avancés et troubleshooting

### Archives

Les anciens README sont archivés dans [docs/old-readmes/](docs/old-readmes/).

---

## Démarrage Rapide

### Prérequis

- Node.js 18+
- Compte Supabase
- MQTT Broker (Aedes inclus)

### Installation

```bash
# Cloner le projet
git clone <repository-url>
cd cloud_code

# Installer les dépendances
npm install

# Configurer l'environnement
cp .env.example .env.local
# Remplir les variables SUPABASE_* et MQTT_BROKER_URL

# Démarrer Next.js
npm run dev

# Démarrer le broker MQTT (terminal séparé)
node mqtt-broker/broker.js

# Démarrer le simulateur de test (optionnel)
node test-device-simulator.js
```

L'application sera accessible sur [http://localhost:3000](http://localhost:3000)

---

## Technologies Principales

- **Frontend** : Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend** : Supabase (PostgreSQL, Auth, Storage, Realtime)
- **MQTT** : Broker Aedes custom intégré à la base de données
- **IoT** : Support ESP32, Arduino, Raspberry Pi

---

## Architecture Simplifiée

```
┌─────────────┐      ┌──────────────┐      ┌──────────┐
│   Next.js   │─────▶│ MQTT Broker  │◀─────│  Device  │
│  (Frontend) │      │   (Aedes)    │      │   IoT    │
└─────────────┘      └──────────────┘      └──────────┘
       │                     │                    │
       └─────────────────────┴────────────────────┘
                             │
                      ┌─────────────┐
                      │  Supabase   │
                      │  PostgreSQL │
                      └─────────────┘
```

---

## Fonctionnalités Clés

- Gestion multi-fabricants avec isolation des données
- Déploiement OTA (Over-The-Air) de firmwares .bin
- Télémétrie temps réel via MQTT
- Statuts de déploiement : pending → sending → sent → acknowledged → applied
- Retry automatique des déploiements échoués
- Signed URLs pour téléchargement sécurisé
- Vérification d'intégrité SHA-256
- Simulateur d'appareil complet pour tests

---

## Contact et Support

Pour toute question, consultez la [documentation complète](docs/) ou les fichiers README spécifiques.

**Cloud Code** - Gérez vos appareils IoT en toute simplicité
