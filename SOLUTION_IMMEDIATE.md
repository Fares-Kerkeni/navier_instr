# ⚡ Solution Immédiate au Problème RLS

## Le Problème
`new row violates row-level security policy for table "laboratories"`

## Solution en 2 Étapes

### ÉTAPE 1: Désactiver RLS Temporairement ⚠️

1. **Allez sur Supabase Dashboard**
   - https://supabase.com/dashboard
   - Sélectionnez votre projet

2. **Ouvrir SQL Editor**
   - Menu → SQL Editor
   - New Query

3. **Copier-Coller ce Code:**

```sql
ALTER TABLE laboratories DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_laboratories DISABLE ROW LEVEL SECURITY;
ALTER TABLE laboratory_invites DISABLE ROW LEVEL SECURITY;
ALTER TABLE devices DISABLE ROW LEVEL SECURITY;
ALTER TABLE measurements DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
```

4. **Cliquez sur RUN** ▶️

5. **Testez l'Application**
   - Rafraîchissez la page
   - Essayez de créer un laboratoire
   - ✅ Ça devrait marcher maintenant!

---

### ÉTAPE 2 (Plus Tard): Réactiver RLS avec Bonnes Politiques

Une fois que tout fonctionne, vous pouvez réactiver RLS avec des politiques correctes:

**Fichier à exécuter:** `ENABLE_RLS_PROPERLY.sql`

Ce script va:
1. Réactiver RLS
2. Créer des politiques permissives pour le développement
3. Vous pourrez restreindre plus tard pour la production

---

## Alternative: Vérification Plus Approfondie

Si même après avoir désactivé RLS ça ne marche pas, le problème est ailleurs. Vérifiez:

### 1. L'utilisateur est-il bien connecté?

Dans la console du navigateur (F12), tapez:

```javascript
const { data: { user } } = await window.supabase.auth.getUser()
console.log('User:', user)
```

Vous devriez voir un objet avec un `id`. Si `user` est null, le problème est l'authentification.

### 2. Supabase Client est-il correctement configuré?

Vérifiez `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. La table existe-t-elle?

Dans SQL Editor:

```sql
SELECT * FROM laboratories LIMIT 1;
```

Si erreur "table does not exist", vous devez d'abord créer les tables avec `supabase/migrations/001_initial_schema.sql`.

---

## Après la Solution

Une fois que ça marche, vous devriez pouvoir:

✅ Créer un laboratoire
✅ Rejoindre un laboratoire avec un code
✅ Ajouter des membres
✅ Créer des appareils (en tant que constructeur)
✅ Assigner des appareils aux labos

---

## Support

Si le problème persiste même après avoir désactivé RLS:

1. Regardez les erreurs dans la console du navigateur (F12 → Console)
2. Regardez les logs Supabase (Dashboard → Logs)
3. Copiez l'erreur exacte et cherchez-la

---

**Commencez par désactiver RLS et testez! 🚀**
