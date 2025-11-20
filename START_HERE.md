# 🚀 COMMENCEZ ICI - Cloud Code

## 👋 Bienvenue !

Votre projet **Cloud Code** est prêt ! Suivez ces étapes pour le lancer.

## ⚡ Installation Rapide (5 minutes)

### Étape 1 : Corriger les permissions npm ⚠️

**IMPORTANT** : Votre système a un problème de permissions npm. Exécutez cette commande :

\`\`\`bash
sudo chown -R $(whoami) ~/.npm
\`\`\`

Entrez votre mot de passe macOS quand demandé.

### Étape 2 : Installer les dépendances

\`\`\`bash
cd /Users/fareskerkeni/Desktop/claude_code
npm install
\`\`\`

⏱️ Cela prendra 2-3 minutes.

### Étape 3 : Configurer les variables d'environnement

\`\`\`bash
cp .env.example .env.local
\`\`\`

Ouvrir `.env.local` et remplir plus tard avec vos clés Supabase.

### Étape 4 : Démarrer l'application

\`\`\`bash
npm run dev
\`\`\`

✅ Ouvrir [http://localhost:3000](http://localhost:3000)

## 🎯 Prochaine Étape : Configurer Supabase

Votre application fonctionne localement, mais pour la rendre pleinement fonctionnelle, vous devez configurer Supabase.

### 1. Créer un compte Supabase

1. Aller sur [https://supabase.com](https://supabase.com)
2. Cliquer sur "Start your project"
3. Se connecter avec GitHub ou Email

### 2. Créer un nouveau projet

1. Cliquer sur "New Project"
2. Remplir :
   - **Name** : cloud-code
   - **Database Password** : Choisir un mot de passe fort (gardez-le !)
   - **Region** : Choisir "Europe West (Ireland)" pour RGPD
3. Cliquer sur "Create new project"

⏱️ Attendre 2-3 minutes que le projet soit créé.

### 3. Récupérer les clés API

Une fois le projet créé :

1. Aller dans **Settings** (icône engrenage) → **API**
2. Vous verrez :
   - **Project URL** : \`https://xxxxx.supabase.co\`
   - **anon public** : Une longue clé commençant par \`eyJhbGc...\`
   - **service_role** : Une autre longue clé (⚠️ à garder secrète)

3. Copier ces valeurs

### 4. Configurer .env.local

Ouvrir le fichier \`.env.local\` et remplacer :

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
\`\`\`

**Remplacez les valeurs par celles que vous avez copiées !**

### 5. Créer la base de données

C'est l'étape la plus importante !

1. Dans Supabase, aller dans **SQL Editor** (icône </>)
2. Cliquer sur **New Query**
3. Ouvrir le fichier \`supabase/migrations/001_initial_schema.sql\`
4. **Copier TOUT le contenu** (Cmd+A, Cmd+C)
5. Le coller dans l'éditeur SQL de Supabase
6. Cliquer sur **Run** (bouton vert en bas à droite)

⏱️ L'exécution prend 5-10 secondes.

✅ Vous devriez voir : **Success. No rows returned**

### 6. Vérifier que tout fonctionne

Dans Supabase :
1. Aller dans **Table Editor**
2. Vous devriez voir toutes les tables :
   - profiles
   - manufacturers
   - laboratories
   - devices
   - measurements
   - alerts
   - etc.

✅ Si vous voyez ces tables, c'est bon !

### 7. Créer votre premier utilisateur

1. Dans Supabase, aller dans **Authentication** → **Users**
2. Cliquer sur **Add user** → **Create new user**
3. Remplir :
   - **Email** : votre@email.com
   - **Password** : choisir un mot de passe
   - **Auto Confirm User** : ✅ OUI (cocher la case)
4. Cliquer sur **Create user**

### 8. Tester la connexion

1. Retourner sur [http://localhost:3000](http://localhost:3000)
2. Cliquer sur "Se connecter"
3. Entrer l'email et mot de passe que vous venez de créer
4. Cliquer sur "Se connecter"

✅ **Vous devriez voir le tableau de bord !**

## 🎉 Félicitations !

Votre application Cloud Code fonctionne !

## 📚 Que faire ensuite ?

### Option 1 : Explorer l'application
- Naviguer dans le dashboard
- Voir les différentes sections
- Se familiariser avec l'interface

### Option 2 : Ajouter des données
1. Dans Supabase Table Editor, ajouter :
   - Un manufacturer
   - Un laboratory
   - Quelques devices
2. Rafraîchir le dashboard pour voir les données

### Option 3 : Lire la documentation
- [README.md](README.md) - Documentation complète
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) - Architecture technique
- [IOT_DEVICE_GUIDE.md](docs/IOT_DEVICE_GUIDE.md) - Connecter des appareils IoT

### Option 4 : Configurer MQTT (Optionnel)

Si vous voulez tester la communication IoT :

**macOS avec Homebrew :**
\`\`\`bash
brew install mosquitto
brew services start mosquitto
\`\`\`

Modifier \`.env.local\` :
\`\`\`env
MQTT_BROKER_URL=mqtt://localhost:1883
\`\`\`

## 🆘 Problèmes ?

### L'installation npm échoue
\`\`\`bash
sudo chown -R $(whoami) ~/.npm
npm cache clean --force
npm install
\`\`\`

### Le port 3000 est occupé
\`\`\`bash
PORT=3001 npm run dev
\`\`\`

### Je ne peux pas me connecter
1. Vérifier que les clés dans \`.env.local\` sont correctes
2. Vérifier que l'utilisateur existe dans Supabase
3. Vérifier que "Auto Confirm User" était coché
4. Redémarrer \`npm run dev\`

### Les tables n'apparaissent pas dans Supabase
1. Vérifier que vous avez bien exécuté le SQL
2. Vérifier qu'il n'y a pas d'erreur dans l'éditeur SQL
3. Réessayer d'exécuter le fichier SQL

### Erreur "Module not found"
\`\`\`bash
rm -rf node_modules package-lock.json
npm install
\`\`\`

## 📞 Besoin d'aide ?

1. **Lire la documentation** : Commencer par [README.md](README.md)
2. **Vérifier les logs** : Regarder la console du navigateur (F12)
3. **Vérifier Supabase** : Logs dans le dashboard Supabase

## 🗺 Vue d'ensemble du projet

Votre projet contient :

| Fichier | Description |
|---------|-------------|
| [START_HERE.md](START_HERE.md) | Ce fichier - démarrage rapide |
| [README.md](README.md) | Documentation principale |
| [QUICKSTART.md](QUICKSTART.md) | Guide ultra-rapide |
| [INSTALLATION.md](INSTALLATION.md) | Installation détaillée |
| [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) | Résumé complet |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture |
| [docs/IOT_DEVICE_GUIDE.md](docs/IOT_DEVICE_GUIDE.md) | Guide IoT |

## ✅ Checklist de démarrage

- [ ] Corriger les permissions npm
- [ ] Installer les dépendances (\`npm install\`)
- [ ] Créer un compte Supabase
- [ ] Créer un projet Supabase
- [ ] Copier les clés API dans \`.env.local\`
- [ ] Exécuter les migrations SQL
- [ ] Créer un utilisateur
- [ ] Tester la connexion
- [ ] Explorer le dashboard
- [ ] Lire la documentation

## 🚀 Commandes utiles

\`\`\`bash
# Démarrer le serveur de développement
npm run dev

# Builder pour la production
npm run build

# Lancer en production
npm start

# Linter le code
npm run lint
\`\`\`

---

**Bon développement avec Cloud Code ! 🎉**

*Si vous avez des questions, consultez la documentation complète dans README.md*
