# Guide d'Installation - Cloud Code

## 📋 Table des matières

1. [Prérequis](#prérequis)
2. [Installation locale](#installation-locale)
3. [Configuration Supabase](#configuration-supabase)
4. [Configuration MQTT](#configuration-mqtt)
5. [Premier démarrage](#premier-démarrage)
6. [Dépannage](#dépannage)

## Prérequis

Avant de commencer, assurez-vous d'avoir installé :

- **Node.js** 18 ou supérieur ([Télécharger](https://nodejs.org/))
- **npm** 9 ou supérieur (inclus avec Node.js)
- Un compte **Supabase** ([Créer un compte](https://supabase.com))
- **Git** pour cloner le projet

### Vérifier les versions installées

\`\`\`bash
node --version  # doit afficher v18.x.x ou supérieur
npm --version   # doit afficher 9.x.x ou supérieur
\`\`\`

## Installation Locale

### 1. Cloner le projet

\`\`\`bash
git clone <repository-url>
cd cloud_code
\`\`\`

### 2. Installer les dépendances

\`\`\`bash
npm install
\`\`\`

Cette commande va installer toutes les dépendances listées dans \`package.json\` :
- Next.js 15
- React 19
- Supabase client
- MQTT client
- TailwindCSS
- Recharts
- Leaflet
- Et toutes les autres dépendances

### 3. Créer le fichier de variables d'environnement

\`\`\`bash
cp .env.example .env.local
\`\`\`

## Configuration Supabase

### 1. Créer un projet Supabase

1. Aller sur [https://supabase.com](https://supabase.com)
2. Cliquer sur "New Project"
3. Remplir les informations :
   - **Name** : cloud-code
   - **Database Password** : Choisir un mot de passe fort
   - **Region** : Choisir la région la plus proche (Europe pour RGPD)
4. Cliquer sur "Create new project"

### 2. Obtenir les clés API

Une fois le projet créé :

1. Aller dans **Settings** → **API**
2. Copier les informations suivantes :
   - **Project URL** : \`https://xxxxx.supabase.co\`
   - **anon public** : Clé publique
   - **service_role** : Clé de service (garder secrète !)

### 3. Configurer .env.local

Ouvrir \`.env.local\` et remplir :

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
\`\`\`

### 4. Exécuter les migrations SQL

1. Dans Supabase, aller dans **SQL Editor**
2. Ouvrir le fichier \`supabase/migrations/001_initial_schema.sql\`
3. Copier tout le contenu
4. Le coller dans l'éditeur SQL de Supabase
5. Cliquer sur **Run** en bas à droite

Cela va créer :
- ✅ Toutes les tables (profiles, devices, measurements, etc.)
- ✅ Les types ENUM
- ✅ Les index pour les performances
- ✅ Les politiques RLS pour la sécurité
- ✅ Les triggers pour les timestamps

### 5. Activer l'authentification Email

1. Aller dans **Authentication** → **Providers**
2. Activer **Email**
3. Configurer les paramètres :
   - Enable Email Confirmations : **OFF** (pour le développement)
   - Enable Email Sign-ups : **ON**

## Configuration MQTT

### Option A : Mosquitto (Local)

#### Installation

**macOS** (avec Homebrew) :
\`\`\`bash
brew install mosquitto
\`\`\`

**Ubuntu/Debian** :
\`\`\`bash
sudo apt-get install mosquitto mosquitto-clients
\`\`\`

**Windows** :
Télécharger depuis [mosquitto.org](https://mosquitto.org/download/)

#### Démarrer Mosquitto

\`\`\`bash
# macOS
brew services start mosquitto

# Linux
sudo systemctl start mosquitto

# Vérifier que ça tourne
mosquitto_sub -h localhost -t test -v
\`\`\`

#### Configurer .env.local

\`\`\`env
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=
MQTT_PASSWORD=
\`\`\`

### Option B : EMQX (Cloud)

1. Créer un compte sur [EMQX Cloud](https://www.emqx.com/en/cloud)
2. Créer un deployment
3. Récupérer les informations de connexion
4. Configurer .env.local :

\`\`\`env
MQTT_BROKER_URL=mqtt://broker.emqx.io:1883
MQTT_USERNAME=votre_username
MQTT_PASSWORD=votre_password
\`\`\`

### Option C : HiveMQ (Cloud)

1. Créer un compte sur [HiveMQ Cloud](https://www.hivemq.com/mqtt-cloud-broker/)
2. Créer un cluster
3. Récupérer les credentials
4. Configurer .env.local

## Premier Démarrage

### 1. Vérifier la configuration

\`\`\`bash
# Vérifier que tous les fichiers sont présents
ls -la

# Vérifier .env.local
cat .env.local
\`\`\`

### 2. Démarrer le serveur de développement

\`\`\`bash
npm run dev
\`\`\`

Vous devriez voir :

\`\`\`
▲ Next.js 15.0.0
- Local:        http://localhost:3000
- Ready in 2.5s
\`\`\`

### 3. Ouvrir l'application

Ouvrir votre navigateur sur [http://localhost:3000](http://localhost:3000)

### 4. Créer le premier utilisateur

1. Aller sur la page de login : [http://localhost:3000/login](http://localhost:3000/login)
2. Créer un compte dans Supabase :
   - Aller dans **Authentication** → **Users**
   - Cliquer sur **Add user**
   - Remplir email et mot de passe
   - Cliquer sur **Create user**

3. Se connecter avec ces identifiants sur l'application

### 5. Modifier le rôle (Optionnel)

Pour devenir admin :

1. Dans Supabase, aller dans **Table Editor** → **profiles**
2. Trouver votre utilisateur
3. Modifier le champ \`role\` de \`laboratory\` à \`admin\`
4. Sauvegarder

## Dépannage

### Erreur : "Module not found"

\`\`\`bash
# Supprimer node_modules et réinstaller
rm -rf node_modules package-lock.json
npm install
\`\`\`

### Erreur : "Supabase connection failed"

- Vérifier que les clés dans \`.env.local\` sont correctes
- Vérifier que le projet Supabase est bien démarré
- Vérifier la connexion internet

### Erreur : "MQTT connection failed"

- Vérifier que Mosquitto est bien démarré :
  \`\`\`bash
  # macOS
  brew services list

  # Linux
  sudo systemctl status mosquitto
  \`\`\`

- Vérifier que le port 1883 n'est pas bloqué par un firewall

### Page blanche au démarrage

1. Ouvrir la console du navigateur (F12)
2. Vérifier les erreurs JavaScript
3. Vérifier que \`npm run dev\` n'affiche pas d'erreurs

### Erreur SQL lors des migrations

- Vérifier que vous avez bien copié TOUT le fichier SQL
- Vérifier qu'aucune table n'existe déjà
- Si besoin, supprimer toutes les tables et recommencer

### Port 3000 déjà utilisé

\`\`\`bash
# Utiliser un autre port
PORT=3001 npm run dev
\`\`\`

## Configuration Avancée

### Changer le port

Dans \`package.json\` :

\`\`\`json
{
  "scripts": {
    "dev": "next dev -p 3001"
  }
}
\`\`\`

### Activer le mode debug MQTT

Dans \`lib/mqtt/client.ts\`, décommenter les lignes de log.

### Configuration PostGIS (Géolocalisation)

Si l'extension PostGIS n'est pas activée :

1. Dans Supabase, aller dans **Database** → **Extensions**
2. Chercher **postgis**
3. Cliquer sur **Enable**

## Prochaines Étapes

✅ Installation terminée !

Maintenant vous pouvez :

1. 📚 Lire la [documentation complète](README.md)
2. 🧪 Créer vos premiers appareils et tester
3. 🔧 Configurer les appareils IoT pour envoyer des données
4. 📊 Explorer les fonctionnalités du dashboard
5. 🚀 Déployer en production sur Vercel

## Support

En cas de problème :

1. Vérifier la [documentation](README.md)
2. Vérifier les logs dans la console
3. Vérifier les logs Supabase
4. Créer une issue sur GitHub

---

**Bon développement avec Cloud Code ! 🎉**
