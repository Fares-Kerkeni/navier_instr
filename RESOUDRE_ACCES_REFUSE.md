# 🔧 Résoudre "Accès refusé à ce fabricant"

## 🎯 Problème

Quand vous essayez d'uploader une configuration, vous voyez:
```
❌ Accès refusé à ce fabricant
```

## 🔍 Cause

Votre compte utilisateur n'est **pas associé** au fabricant dans la table `user_manufacturers`.

Le système vérifie cette association ici:
```typescript
// app/api/config/upload/route.ts ligne 52-64
const { data: userManufacturer } = await supabase
  .from('user_manufacturers')
  .select('*')
  .eq('user_id', user.id)
  .eq('manufacturer_id', manufacturer_id)
  .single()

if (!userManufacturer) {
  return { error: 'Accès refusé à ce fabricant' }
}
```

## ✅ Solution Rapide (3 étapes)

### Étape 1: Trouver vos IDs dans Supabase SQL Editor

Allez sur: **Supabase → SQL Editor → New query**

```sql
-- 1. Trouvez votre USER ID
SELECT id, email, role
FROM profiles
WHERE email = 'votre.email@example.com';  -- ← Changez votre email
```

**Copiez l'ID** (quelque chose comme: `abc123-def456-...`)

```sql
-- 2. Trouvez votre MANUFACTURER ID
SELECT id, name
FROM manufacturers
ORDER BY created_at DESC;
```

**Copiez l'ID** du fabricant auquel vous voulez accéder

### Étape 2: Créer l'association

Dans le même SQL Editor:

```sql
INSERT INTO user_manufacturers (user_id, manufacturer_id, role)
VALUES (
  'abc123-def456-...',  -- ← Votre USER ID de l'étape 1
  'xyz789-abc123-...',  -- ← Votre MANUFACTURER ID de l'étape 1
  'admin'
)
ON CONFLICT (user_id, manufacturer_id)
DO UPDATE SET role = 'admin', updated_at = NOW();
```

Cliquez sur **Run** ou `Ctrl+Enter`

### Étape 3: Vérifier

```sql
SELECT
  um.id,
  p.email,
  m.name as fabricant,
  um.role
FROM user_manufacturers um
JOIN profiles p ON p.id = um.user_id
JOIN manufacturers m ON m.id = um.manufacturer_id
WHERE p.email = 'votre.email@example.com';  -- ← Votre email
```

Vous devriez voir **1 ligne** avec:
- ✅ Votre email
- ✅ Le nom du fabricant
- ✅ Le rôle "admin"

### Étape 4: Tester

1. **Rafraîchissez** votre page web (F5)
2. Essayez d'uploader une configuration
3. Ça devrait marcher! 🎉

## 📋 Scripts SQL Disponibles

J'ai créé 2 fichiers SQL pour vous aider:

### 1. **[QUICK_FIX_ACCESS.sql](QUICK_FIX_ACCESS.sql)** - Solution rapide
- Simple et direct
- 3 requêtes à exécuter

### 2. **[FIX_MANUFACTURER_ACCESS.sql](FIX_MANUFACTURER_ACCESS.sql)** - Diagnostic complet
- Vérifie tout le système
- Diagnostic détaillé
- Script automatisé avec DO block

## 🔄 Processus complet

```
┌─────────────────────────────────────────────┐
│  1. Utilisateur se connecte                 │
│     email: user@example.com                 │
│     → crée un profil dans 'profiles'        │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────┐
│  2. Fabricant existe dans 'manufacturers'   │
│     name: "Ma Société"                      │
│     id: xyz-789                             │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────┐
│  3. ASSOCIATION MANQUANTE! ❌               │
│     Table: user_manufacturers               │
│     user_id: abc-123                        │
│     manufacturer_id: xyz-789                │
│     role: admin                             │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────┐
│  4. Upload de configuration                 │
│     → API vérifie user_manufacturers        │
│     → Pas d'association trouvée             │
│     → ❌ "Accès refusé"                     │
└─────────────────────────────────────────────┘
```

**Après le fix:**

```
┌─────────────────────────────────────────────┐
│  3. ASSOCIATION CRÉÉE! ✅                   │
│     Table: user_manufacturers               │
│     user_id: abc-123                        │
│     manufacturer_id: xyz-789                │
│     role: admin                             │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────┐
│  4. Upload de configuration                 │
│     → API vérifie user_manufacturers        │
│     → Association trouvée ✅                │
│     → Upload autorisé! 🎉                   │
└─────────────────────────────────────────────┘
```

## 🎯 Comprendre les rôles

Dans la table `user_manufacturers`, le champ `role` peut être:

| Rôle | Permissions |
|------|-------------|
| `admin` | Toutes les permissions (recommandé) |
| `manager` | Peut gérer les configs mais pas les utilisateurs |
| `viewer` | Lecture seule |

Pour uploader des configurations, utilisez **`admin`** ou **`manager`**.

## 🔍 Diagnostic Avancé

Si la solution rapide ne fonctionne pas, utilisez le script de diagnostic complet:

```bash
# Dans Supabase SQL Editor, ouvrez:
# FIX_MANUFACTURER_ACCESS.sql

# Exécutez les requêtes une par une pour voir:
# 1. Votre profil utilisateur
# 2. Les fabricants existants
# 3. Les associations existantes
# 4. Les appareils du fabricant
# 5. Les configurations existantes
```

## ⚠️ Points de vérification

### ✅ Checklist avant d'uploader une config:

- [ ] Vous êtes connecté avec le bon compte
- [ ] Le fabricant existe dans la table `manufacturers`
- [ ] Votre user_id existe dans `profiles`
- [ ] L'association existe dans `user_manufacturers`
- [ ] Le rôle est `admin` ou `manager`

### ❌ Erreurs courantes:

1. **Mauvais email dans les requêtes SQL**
   - Vérifiez que vous utilisez le même email que pour la connexion

2. **UUID mal copié**
   - Les UUID ressemblent à: `550e8400-e29b-41d4-a716-446655440000`
   - Vérifiez qu'il n'y a pas d'espaces avant/après

3. **Fabricant créé mais pas d'association**
   - Normal lors de la première création
   - Il faut créer manuellement l'association

4. **Cache du navigateur**
   - Après avoir fixé, rafraîchissez la page (F5)
   - Ou déconnectez-vous et reconnectez-vous

## 🚀 Après le fix

Une fois l'association créée, vous pourrez:

1. ✅ Uploader des configurations
2. ✅ Voir tous les appareils du fabricant
3. ✅ Déployer des configurations
4. ✅ Voir l'historique des déploiements

## 📚 Fichiers concernés

- **API Upload**: [app/api/config/upload/route.ts](app/api/config/upload/route.ts) (ligne 52-64)
- **API Deploy**: [app/api/config/deploy/route.ts](app/api/config/deploy/route.ts)
- **Page Config**: [app/dashboard/manufacturer/configurations/page.tsx](app/dashboard/manufacturer/configurations/page.tsx)

## 💡 Pour aller plus loin

Si vous voulez automatiser la création de l'association lors de l'inscription:

1. Créez un trigger PostgreSQL
2. Ou ajoutez la logique dans votre processus d'onboarding
3. Ou utilisez une page d'administration pour gérer les associations

---

**Besoin d'aide?** Vérifiez les logs de la console navigateur (F12 → Console) pour plus de détails sur l'erreur.
