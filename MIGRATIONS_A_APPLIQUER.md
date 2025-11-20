# 🚀 Migrations à Appliquer Manuellement

## Migration 007: device_claims

**Statut**: ⚠️ À APPLIQUER MANUELLEMENT

Cette migration crée la table `device_claims` qui est nécessaire pour :
- La page "Demandes" du dashboard manufacturer
- Les badges de notification dans la sidebar
- Le système de demande d'appareils par les laboratoires

### Instructions :

1. Allez sur le **SQL Editor de Supabase** : https://supabase.com/dashboard/project/_/sql/new

2. Copiez-collez le contenu du fichier `/supabase/migrations/007_create_device_claims.sql`

3. Cliquez sur **RUN** pour exécuter la migration

4. Vérifiez que la table a bien été créée dans la section **Table Editor**

### Alternative rapide :

Vous pouvez aussi exécuter la commande suivante qui affichera le SQL à copier :
```bash
node apply_migration_007.js
```

---

## Problèmes Résolus par Cette Migration

✅ La table `device_claims` sera créée avec :
- Champs pour gérer les demandes (pending, approved, rejected)
- Policies RLS pour sécuriser l'accès
- Indexes pour de meilleures performances
- Triggers pour auto-update de `updated_at`

✅ Les fonctions RPC seront créées :
- `approve_device_claim(claim_id)` - Approuver une demande
- `reject_device_claim(claim_id, reason)` - Rejeter une demande

✅ Les badges de la navigation afficheront le bon compte de demandes en attente

---

## Autres Actions Nécessaires

### 1. Corriger les comparaisons de status ❌

Dans plusieurs fichiers, le code compare `status === 'online'` alors que le type DeviceStatus utilise `'active'`.

**Fichiers à corriger** (23 occurrences) :
- `/app/dashboard/manufacturer/devices/page.tsx`
- `/components/dashboard/manufacturer-devices-page.tsx`
- Et autres pages manufacturer...

**Correction** : Remplacer `'online'` → `'active'`

### 2. Compléter les requêtes SELECT ⚠️

Les pages manufacturer récupèrent des données partielles mais TypeScript attend le type Device complet.

**Exemple de correction** :
```typescript
// ❌ AVANT
.select('id, serial_number, name, model, status')

// ✅ APRÈS
.select(`
  id, serial_number, name, manufacturer_id, laboratory_id,
  group_id, model, firmware_version, hardware_version, status,
  location, address, mqtt_client_id, last_seen, created_at,
  updated_at, metadata, additional_info, label
`)
```

---

## Vérification Post-Migration

Après avoir appliqué la migration 007, vérifiez que :

1. ✅ La table `device_claims` existe dans Supabase Table Editor
2. ✅ Les fonctions `approve_device_claim` et `reject_device_claim` existent dans SQL Editor
3. ✅ La page `/dashboard/manufacturer/claims` ne génère plus d'erreur
4. ✅ Les badges de la sidebar affichent les comptes corrects

---

## Support

Si vous rencontrez des problèmes :
1. Vérifiez les logs de la console Next.js
2. Vérifiez les logs PostgreSQL dans Supabase Dashboard
3. Assurez-vous que votre utilisateur a le rôle 'manufacturer' dans la table profiles
