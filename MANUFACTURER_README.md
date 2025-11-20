# Compte Constructeur - CloudCode

## Identifiants du Constructeur Principal

**Email:** `constructeur@cloudcode.com`
**Mot de passe:** `Constructeur2024!`

## Création du compte

### Option 1: Via Supabase Dashboard (Recommandé)

1. Accédez à votre projet Supabase
2. Allez dans **Authentication** > **Users**
3. Cliquez sur **Add User**
4. Remplissez:
   - Email: `constructeur@cloudcode.com`
   - Password: `Constructeur2024!`
   - Confirmez la création
5. Une fois créé, exécutez la migration `006_create_manufacturer_account.sql` pour configurer le profil

### Option 2: Via l'API Supabase

```javascript
const { data, error } = await supabase.auth.admin.createUser({
  email: 'constructeur@cloudcode.com',
  password: 'Constructeur2024!',
  email_confirm: true,
  user_metadata: {
    full_name: 'CloudCode Manufacturer'
  }
})
```

### Option 3: Via SQL (après création manuelle)

Après avoir créé l'utilisateur via le Dashboard:

```sql
-- Récupérer l'ID de l'utilisateur
SELECT id FROM auth.users WHERE email = 'constructeur@cloudcode.com';

-- Mettre à jour le profil
UPDATE profiles
SET role = 'manufacturer', full_name = 'CloudCode Manufacturer'
WHERE id = 'USER_ID_ICI';

-- Créer l'entrée manufacturer
INSERT INTO manufacturers (user_id, company_name, contact_email, description, is_verified)
VALUES (
  'USER_ID_ICI',
  'CloudCode Manufacturer',
  'constructeur@cloudcode.com',
  'Constructeur principal de la plateforme CloudCode',
  true
);
```

## Connexion

1. Allez sur la page de connexion: `http://localhost:3000/login`
2. Entrez les identifiants:
   - Email: `constructeur@cloudcode.com`
   - Mot de passe: `Constructeur2024!`
3. Vous serez automatiquement redirigé vers `/dashboard/manufacturer`

## Fonctionnalités disponibles

Le constructeur a accès à:

### 📱 Gestion des Appareils
- Ajouter de nouveaux appareils
- Voir tous les appareils (assignés et non assignés)
- Assigner des appareils aux laboratoires
- Retirer des appareils des laboratoires
- Mettre à jour les configurations et firmwares

### 🗺️ Carte des Appareils
- Visualiser la localisation de tous les appareils
- Filtrer par laboratoire
- Voir les détails de chaque appareil
- Statistiques en temps réel

### 🔑 Accès Temporaires
- Utiliser un code d'accès fourni par un laboratoire
- Accéder temporairement (30 minutes) à l'interface d'un laboratoire
- Voir les données en lecture seule

## Restrictions

Le constructeur:
- ✅ Peut gérer tous les appareils
- ✅ Peut voir où sont localisés les appareils
- ✅ Peut mettre à jour les configurations et firmwares
- ❌ Ne peut PAS voir les données de prélèvement sans code d'accès
- ❌ Ne peut PAS accéder aux analyses des laboratoires sans autorisation
- ❌ A uniquement un accès en lecture seule lors d'un accès temporaire

## Support

Pour toute question concernant le compte constructeur, contactez l'administrateur système.

## Sécurité

⚠️ **Important:**
- Ne partagez jamais ces identifiants
- Changez le mot de passe régulièrement
- Ce compte a des privilèges étendus sur les appareils
