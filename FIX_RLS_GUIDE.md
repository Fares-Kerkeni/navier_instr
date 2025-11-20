# Guide: Correction des Politiques RLS

## Problème
Erreur lors de la création d'un laboratoire: `new row violates row-level security policy for table "laboratories"`

## Cause
Les politiques RLS (Row Level Security) de Supabase bloquent les insertions dans les tables `laboratories`, `user_laboratories`, et `laboratory_invites`.

## Solution

### Option 1: Via l'Interface Supabase (Recommandé)

1. **Aller sur Supabase Dashboard**
   - https://supabase.com/dashboard
   - Sélectionnez votre projet

2. **Ouvrir l'Éditeur SQL**
   - Menu latéral → SQL Editor
   - Cliquez sur "+ New query"

3. **Copier-Coller le Script**
   - Ouvrez le fichier `supabase/migrations/003_fix_rls_policies.sql`
   - Copiez tout le contenu
   - Collez dans l'éditeur SQL

4. **Exécuter**
   - Cliquez sur "Run" ou appuyez sur Ctrl/Cmd + Enter
   - Vérifiez qu'il n'y a pas d'erreurs

5. **Vérifier**
   - Allez dans "Authentication" → "Policies"
   - Vérifiez que les nouvelles politiques apparaissent

### Option 2: Via la CLI Supabase

```bash
# Si vous avez installé la CLI Supabase
supabase db push

# Ou exécutez directement le fichier
supabase db execute -f supabase/migrations/003_fix_rls_policies.sql
```

### Option 3: Manuellement (Interface Web)

Si vous préférez créer les politiques une par une:

#### 1. Table `laboratories`

**Politique INSERT:**
- Name: `Users can create labs`
- Target Roles: `authenticated`
- USING expression: (vide)
- WITH CHECK expression: `true`

**Politique UPDATE:**
- Name: `Lab admins can update`
- Target Roles: `authenticated`
- USING expression:
```sql
EXISTS (
    SELECT 1 FROM user_laboratories
    WHERE user_laboratories.laboratory_id = laboratories.id
    AND user_laboratories.user_id = auth.uid()
    AND user_laboratories.is_admin = TRUE
)
```

#### 2. Table `user_laboratories`

**Politique INSERT:**
- Name: `Users can insert into user_laboratories`
- Target Roles: `authenticated`
- USING expression: (vide)
- WITH CHECK expression: `auth.uid() = user_id`

**Politique UPDATE:**
- Name: `Lab admins can update members`
- Target Roles: `authenticated`
- USING expression:
```sql
EXISTS (
    SELECT 1 FROM user_laboratories ul
    WHERE ul.laboratory_id = user_laboratories.laboratory_id
    AND ul.user_id = auth.uid()
    AND ul.is_admin = TRUE
)
```

**Politique DELETE:**
- Name: `Lab admins can delete members`
- Target Roles: `authenticated`
- USING expression:
```sql
EXISTS (
    SELECT 1 FROM user_laboratories ul
    WHERE ul.laboratory_id = user_laboratories.laboratory_id
    AND ul.user_id = auth.uid()
    AND ul.is_admin = TRUE
)
```

#### 3. Table `laboratory_invites`

**Politique INSERT:**
- Name: `Users can create invite codes`
- Target Roles: `authenticated`
- USING expression: (vide)
- WITH CHECK expression: `true`

**Politique SELECT:**
- Name: `Anyone can read active invite codes`
- Target Roles: `authenticated`
- USING expression: `is_active = true`

**Politique UPDATE:**
- Name: `Lab admins can update invites`
- Target Roles: `authenticated`
- USING expression:
```sql
EXISTS (
    SELECT 1 FROM user_laboratories
    WHERE user_laboratories.laboratory_id = laboratory_invites.laboratory_id
    AND user_laboratories.user_id = auth.uid()
    AND user_laboratories.is_admin = TRUE
)
```

#### 4. Table `devices`

**Politique INSERT (Constructeurs):**
- Name: `Manufacturers can create devices`
- Target Roles: `authenticated`
- USING expression: (vide)
- WITH CHECK expression:
```sql
EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'manufacturer'
)
```

**Politique UPDATE (Constructeurs):**
- Name: `Manufacturers can update devices`
- Target Roles: `authenticated`
- USING expression:
```sql
EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'manufacturer'
)
```

**Politique UPDATE (Admins Lab):**
- Name: `Lab admins can update their devices`
- Target Roles: `authenticated`
- USING expression:
```sql
laboratory_id IN (
    SELECT laboratory_id FROM user_laboratories
    WHERE user_id = auth.uid()
    AND is_admin = TRUE
)
```

## Vérification Post-Migration

### Test 1: Créer un Laboratoire

1. Déconnectez-vous de l'application
2. Allez sur `/signup`
3. Choisissez "Créer un laboratoire"
4. Remplissez le formulaire
5. Cliquez sur "Créer mon laboratoire"
6. ✅ Vous devriez être redirigé vers `/dashboard` sans erreur

### Test 2: Rejoindre un Laboratoire

1. Notez le code d'invitation créé au Test 1
2. Déconnectez-vous
3. Allez sur `/signup`
4. Choisissez "Rejoindre un laboratoire"
5. Saisissez le code d'invitation
6. ✅ Vous devriez rejoindre le laboratoire sans erreur

### Test 3: Constructeur Ajoute un Appareil

1. Déconnectez-vous
2. Allez sur `/signup-manufacturer`
3. Créez un compte constructeur
4. Allez sur `/dashboard/manufacturer`
5. Cliquez "+ Nouvel Appareil"
6. Remplissez le formulaire
7. ✅ L'appareil devrait être créé sans erreur

## Débogage

Si l'erreur persiste:

### 1. Vérifier RLS est activé

```sql
-- Dans l'éditeur SQL Supabase
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('laboratories', 'user_laboratories', 'laboratory_invites', 'devices');
```

Toutes les tables devraient avoir `rowsecurity = true`.

### 2. Lister toutes les politiques

```sql
SELECT
    schemaname,
    tablename,
    policyname,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('laboratories', 'user_laboratories', 'laboratory_invites', 'devices')
ORDER BY tablename, policyname;
```

### 3. Vérifier l'utilisateur est authentifié

```sql
SELECT auth.uid();
```

Devrait retourner un UUID si vous êtes connecté.

### 4. Tester manuellement

```sql
-- Essayer d'insérer un labo manuellement
INSERT INTO laboratories (name, description, contact_email)
VALUES ('Test Lab', 'Test', 'test@example.com');
```

Si ça fonctionne, le problème est dans le code. Si ça échoue, le problème est dans les politiques RLS.

## Alternative: Désactiver RLS Temporairement (⚠️ Développement Seulement)

**⚠️ NE JAMAIS FAIRE EN PRODUCTION**

```sql
-- Désactiver RLS sur les tables
ALTER TABLE laboratories DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_laboratories DISABLE ROW LEVEL SECURITY;
ALTER TABLE laboratory_invites DISABLE ROW LEVEL SECURITY;
ALTER TABLE devices DISABLE ROW LEVEL SECURITY;
```

Pour réactiver:

```sql
ALTER TABLE laboratories ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_laboratories ENABLE ROW LEVEL SECURITY;
ALTER TABLE laboratory_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
```

## Contact Support

Si le problème persiste après avoir appliqué toutes ces étapes:

1. Vérifiez les logs Supabase (Dashboard → Logs)
2. Vérifiez la console du navigateur pour les erreurs
3. Vérifiez que `auth.uid()` retourne bien un UUID
4. Vérifiez que le rôle de l'utilisateur est correct dans la table `profiles`

---

**La migration devrait résoudre le problème! 🚀**

Une fois appliquée, vous pourrez créer des laboratoires et ajouter des appareils sans erreur.
