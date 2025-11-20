# 🔧 Dépannage - Cloud Code

## Erreur : "Database error creating new user"

### Problème

Vous voyez cette erreur dans Supabase lorsque vous essayez de créer un utilisateur :
```
Failed to create user: Database error creating new user
```

### Causes Possibles

1. Le trigger automatique de création de profil échoue
2. La table `profiles` n'existe pas
3. Les permissions RLS sont trop restrictives
4. Le trigger essaie d'accéder à des données non disponibles

### Solution 1 : Vérifier que les Migrations SQL sont Exécutées

#### Étape 1 : Vérifier les tables

1. Aller dans Supabase → **Table Editor**
2. Vérifier que vous voyez ces tables :
   - ✅ profiles
   - ✅ manufacturers
   - ✅ laboratories
   - ✅ devices
   - etc.

**Si les tables n'existent pas :**

1. Aller dans **SQL Editor**
2. Cliquer sur **New Query**
3. Ouvrir le fichier `supabase/migrations/001_initial_schema.sql`
4. **Copier TOUT le contenu**
5. Le coller dans l'éditeur SQL
6. Cliquer sur **Run**

#### Étape 2 : Vérifier le trigger

Exécutez cette requête dans **SQL Editor** :

\`\`\`sql
-- Vérifier que le trigger existe
SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
\`\`\`

Si le trigger n'existe pas, réexécutez le fichier de migration complet.

### Solution 2 : Créer Manuellement le Profil (Temporaire)

Si le trigger ne fonctionne pas, créez l'utilisateur et le profil manuellement :

#### Étape 1 : Créer l'utilisateur sans auto-confirmation

1. Aller dans **Authentication** → **Users**
2. Cliquer sur **Add user** → **Create new user**
3. Remplir :
   - Email : `votre@email.com`
   - Password : votre mot de passe
   - **DÉCOCHER** "Auto Confirm User" (important !)
4. Cliquer sur **Create user**

#### Étape 2 : Créer le profil manuellement

1. **Copier l'ID de l'utilisateur** (affiché dans la colonne ID)
2. Aller dans **SQL Editor**
3. Exécuter cette requête (remplacez les valeurs) :

\`\`\`sql
-- Remplacez 'USER_ID' par l'ID copié
-- Remplacez 'votre@email.com' par votre email
INSERT INTO public.profiles (id, email, role, created_at, updated_at)
VALUES (
  'USER_ID',  -- Remplacer par l'ID de l'utilisateur
  'votre@email.com',  -- Remplacer par votre email
  'laboratory',  -- ou 'admin', 'manufacturer'
  NOW(),
  NOW()
);
\`\`\`

#### Étape 3 : Confirmer l'email

1. Retourner dans **Authentication** → **Users**
2. Trouver votre utilisateur
3. Cliquer sur les 3 points (...)
4. Cliquer sur **Confirm email**

### Solution 3 : Recréer le Trigger (Recommandé)

Exécutez ce SQL pour recréer le trigger avec une meilleure gestion d'erreurs :

\`\`\`sql
-- Supprimer l'ancien trigger s'il existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS create_profile_for_user();

-- Créer la nouvelle fonction avec gestion d'erreurs
CREATE OR REPLACE FUNCTION create_profile_for_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insérer le profil uniquement si l'email existe
  IF NEW.email IS NOT NULL THEN
    INSERT INTO public.profiles (id, email, role, created_at, updated_at)
    VALUES (
      NEW.id,
      NEW.email,
      'laboratory',  -- Rôle par défaut
      NOW(),
      NOW()
    )
    ON CONFLICT (id) DO NOTHING;  -- Ignorer si le profil existe déjà
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Logger l'erreur mais ne pas bloquer la création de l'utilisateur
    RAISE WARNING 'Error creating profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer le trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_profile_for_user();
\`\`\`

**Ensuite, créez un nouvel utilisateur normalement.**

### Solution 4 : Désactiver Temporairement le Trigger

Si vous voulez créer des utilisateurs sans le trigger :

\`\`\`sql
-- Désactiver le trigger
ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created;
\`\`\`

**Puis créez vos utilisateurs et leurs profils manuellement (voir Solution 2).**

**Pour réactiver le trigger plus tard :**

\`\`\`sql
-- Réactiver le trigger
ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;
\`\`\`

### Solution 5 : Vérifier les Politiques RLS

Les politiques RLS peuvent bloquer la création. Vérifiez et ajustez temporairement :

\`\`\`sql
-- Vérifier les politiques sur profiles
SELECT * FROM pg_policies WHERE tablename = 'profiles';

-- TEMPORAIREMENT désactiver RLS pour tester (NE PAS FAIRE EN PRODUCTION)
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Créer un utilisateur

-- Réactiver RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
\`\`\`

### Méthode Recommandée : Étape par Étape

Voici la méthode la plus simple et la plus fiable :

#### 1. Réinitialiser Complètement la Base de Données

**⚠️ ATTENTION : Cela supprimera toutes vos données !**

\`\`\`sql
-- Supprimer toutes les tables
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS maintenance_logs CASCADE;
DROP TABLE IF EXISTS device_firmware_updates CASCADE;
DROP TABLE IF EXISTS firmware_updates CASCADE;
DROP TABLE IF EXISTS alerts CASCADE;
DROP TABLE IF EXISTS measurements CASCADE;
DROP TABLE IF EXISTS device_events CASCADE;
DROP TABLE IF EXISTS devices CASCADE;
DROP TABLE IF EXISTS device_groups CASCADE;
DROP TABLE IF EXISTS user_laboratories CASCADE;
DROP TABLE IF EXISTS user_manufacturers CASCADE;
DROP TABLE IF EXISTS laboratories CASCADE;
DROP TABLE IF EXISTS manufacturers CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Supprimer les fonctions et triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS create_profile_for_user();
DROP FUNCTION IF EXISTS update_updated_at();
\`\`\`

#### 2. Réexécuter les Migrations

1. Ouvrir `supabase/migrations/001_initial_schema.sql`
2. Copier TOUT le contenu
3. Le coller dans SQL Editor
4. Exécuter

#### 3. Créer le Premier Utilisateur

Maintenant, créez un utilisateur :

1. **Authentication** → **Users** → **Add user**
2. Email + Password
3. ✅ Cocher "Auto Confirm User"
4. Create user

**Le profil devrait être créé automatiquement !**

#### 4. Vérifier

Aller dans **Table Editor** → **profiles**

Vous devriez voir votre utilisateur avec :
- id (UUID)
- email
- role: laboratory
- created_at
- updated_at

### Test Final

Pour tester que tout fonctionne :

\`\`\`sql
-- Voir tous les profils
SELECT * FROM public.profiles;

-- Voir tous les utilisateurs auth
SELECT id, email, created_at FROM auth.users;

-- Vérifier que le trigger existe
SELECT
  tgname as trigger_name,
  proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgname = 'on_auth_user_created';
\`\`\`

## Autres Erreurs Courantes

### "relation public.profiles does not exist"

**Solution :** Les migrations ne sont pas exécutées. Suivre Solution 1.

### "permission denied for table profiles"

**Solution :** Problème de RLS. Exécuter :

\`\`\`sql
-- Vérifier que vous êtes connecté en tant que service role
SELECT current_user;

-- Si besoin, ajuster les politiques RLS
\`\`\`

### "duplicate key value violates unique constraint"

**Solution :** Un profil existe déjà pour cet utilisateur. Supprimer l'ancien :

\`\`\`sql
-- Supprimer le profil existant
DELETE FROM public.profiles WHERE email = 'votre@email.com';

-- Ou supprimer l'utilisateur et recommencer
-- (dans Authentication UI)
\`\`\`

## Méthode Ultra-Simple (Sans Supabase Auth)

Si vous voulez juste tester l'application rapidement :

### Créer un Utilisateur Directement dans la Base

\`\`\`sql
-- 1. Créer un utilisateur auth (avec mot de passe hashé)
INSERT INTO auth.users (
  id,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data
)
VALUES (
  gen_random_uuid(),
  'test@cloudcode.com',
  crypt('password123', gen_salt('bf')),  -- Mot de passe: password123
  NOW(),
  NOW(),
  NOW(),
  '{}'::jsonb
);

-- 2. Récupérer l'ID créé
SELECT id, email FROM auth.users WHERE email = 'test@cloudcode.com';

-- 3. Créer le profil manuellement (remplacer USER_ID)
INSERT INTO public.profiles (id, email, role, created_at, updated_at)
VALUES (
  'USER_ID',  -- Remplacer par l'ID de l'étape 2
  'test@cloudcode.com',
  'admin',  -- Role admin pour avoir tous les droits
  NOW(),
  NOW()
);
\`\`\`

**Identifiants de test :**
- Email : `test@cloudcode.com`
- Mot de passe : `password123`

## Support

Si rien ne fonctionne :

1. **Vérifier les logs Supabase** : Database → Logs
2. **Consulter la documentation** : [Supabase Auth](https://supabase.com/docs/guides/auth)
3. **Partager les logs d'erreur** : Copier le message d'erreur complet

## Checklist de Dépannage

- [ ] Les migrations SQL sont exécutées
- [ ] La table `profiles` existe
- [ ] Le trigger `on_auth_user_created` existe
- [ ] Les politiques RLS sont correctes
- [ ] Auto Confirm User est coché
- [ ] L'email est valide et unique
- [ ] Pas de profil existant avec le même ID

---

**Bonne chance ! 🚀**

*Si le problème persiste, consultez les logs dans Supabase Dashboard → Logs*
