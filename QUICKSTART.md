# 🚀 Démarrage Rapide - Cloud Code

## ⚠️ Étape Importante : Corriger les Permissions npm

Avant toute chose, vous devez corriger un problème de permissions npm sur votre système.

Ouvrez un terminal et exécutez cette commande :

\`\`\`bash
sudo chown -R $(whoami) ~/.npm
\`\`\`

Entrez votre mot de passe lorsque demandé.

## Installation en 5 minutes

### 1. Installer les dépendances

\`\`\`bash
cd /Users/fareskerkeni/Desktop/claude_code
npm install
\`\`\`

### 2. Créer le fichier .env.local

\`\`\`bash
cp .env.example .env.local
\`\`\`

### 3. Configurer Supabase

1. Créer un compte sur [supabase.com](https://supabase.com)
2. Créer un nouveau projet
3. Copier l'URL et les clés API
4. Éditer `.env.local` avec vos informations :

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=votre_cle_anon
SUPABASE_SERVICE_ROLE_KEY=votre_cle_service
\`\`\`

### 4. Créer la base de données

1. Dans Supabase, aller dans **SQL Editor**
2. Copier le contenu de `supabase/migrations/001_initial_schema.sql`
3. Le coller dans l'éditeur et exécuter

### 5. Démarrer l'application

\`\`\`bash
npm run dev
\`\`\`

Ouvrir [http://localhost:3000](http://localhost:3000)

## ✅ C'est tout !

Votre application Cloud Code est maintenant prête.

## 📝 Créer votre premier utilisateur

1. Dans Supabase, aller dans **Authentication** → **Users**
2. Cliquer sur **Add user**
3. Créer un utilisateur avec email et mot de passe
4. Se connecter sur l'application

## 📚 Documentation complète

- [README.md](README.md) - Documentation complète
- [INSTALLATION.md](INSTALLATION.md) - Guide d'installation détaillé

## 🆘 Problèmes ?

### Erreur de permissions npm

\`\`\`bash
sudo chown -R $(whoami) ~/.npm
npm cache clean --force
npm install
\`\`\`

### Port 3000 occupé

\`\`\`bash
npm run dev -- -p 3001
\`\`\`

### Erreur Supabase

Vérifiez que :
- Les clés dans .env.local sont correctes
- Le projet Supabase est actif
- Les migrations SQL sont bien exécutées

## 🎯 Prochaines Étapes

1. ✅ Créer des constructeurs et laboratoires
2. ✅ Ajouter des appareils
3. ✅ Configurer MQTT pour recevoir des données
4. ✅ Explorer le dashboard
5. ✅ Déployer en production

Bon développement ! 🎉
