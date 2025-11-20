# Migration vers le système simplifié de configuration

## 🎯 Objectif

Ce guide vous aide à migrer du système complexe (avec `device_models`) vers le système simplifié basé sur `devices.model`.

## 📋 Prérequis

- Accès au Supabase Dashboard
- Accès SQL Editor
- Backup de votre base de données (recommandé)

## 🔄 Étapes de migration

### Étape 1: Backup (IMPORTANT)

Avant toute modification, faites un backup de votre base de données :

```bash
# Dans le Supabase Dashboard > Database > Backups
# Ou via CLI si configuré
```

### Étape 2: Exécuter la migration SQL

1. Ouvrez **Supabase Dashboard**
2. Allez dans **SQL Editor**
3. Créez une nouvelle requête
4. Copiez le contenu du fichier `supabase/migrations/010_simplify_config_system.sql`
5. Exécutez la requête

**Que fait cette migration ?**
- ✅ Supprime la table `device_models` (non nécessaire)
- ✅ Modifie `device_config_versions` pour utiliser `model_name` (string) au lieu de `model_id`
- ✅ Supprime la colonne `model_id` de `devices`
- ✅ Garde `devices.model` comme référence principale
- ✅ Crée des fonctions SQL helpers :
  - `get_manufacturer_models(p_manufacturer_id)` : Liste les modèles avec statistiques
  - `get_devices_with_config(p_manufacturer_id)` : Liste les appareils avec leur config
- ✅ Met à jour les RLS policies

### Étape 3: Vérifier la migration

Après l'exécution, vérifiez que tout fonctionne :

```sql
-- Vérifier que la colonne model_name existe
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'device_config_versions'
  AND column_name = 'model_name';

-- Vérifier que device_models n'existe plus
SELECT table_name
FROM information_schema.tables
WHERE table_name = 'device_models';
-- Devrait retourner 0 résultat

-- Tester la fonction get_manufacturer_models
SELECT * FROM get_manufacturer_models('VOTRE_MANUFACTURER_ID');

-- Tester la fonction get_devices_with_config
SELECT * FROM get_devices_with_config('VOTRE_MANUFACTURER_ID');
```

### Étape 4: Démarrer l'application

```bash
npm run dev
```

### Étape 5: Tester les nouvelles pages

1. **Configurations par modèle** : `/dashboard/manufacturer/configurations`
   - Devrait afficher tous les modèles détectés depuis `devices.model`
   - Possibilité d'uploader des versions pour chaque modèle

2. **Vue des appareils** : `/dashboard/manufacturer/devices/configs`
   - Liste tous vos appareils avec leur modèle et config actuelle
   - Filtres par modèle et recherche

3. **Assigner configurations** : `/dashboard/manufacturer/configurations/assign`
   - Wizard en 3 étapes :
     1. Sélectionner le modèle
     2. Sélectionner la version
     3. Sélectionner les appareils cibles

4. **Historique des déploiements** : `/dashboard/manufacturer/deployments`
   - Suivi en temps réel des déploiements

## 🆕 Nouvelles fonctionnalités

### Workflow simplifié

**Avant** (système complexe) :
1. Créer manuellement un modèle dans `device_models`
2. Uploader une configuration liée au modèle
3. Assigner aux appareils

**Maintenant** (système simplifié) :
1. Le système détecte automatiquement les modèles depuis vos appareils
2. Uploader une configuration pour un modèle
3. Assigner aux appareils via le wizard

### Détection automatique des modèles

Le système liste automatiquement tous les modèles uniques depuis le champ `devices.model`.

Par exemple, si vous avez :
- 5 appareils avec `model = "AIRSAMPLER-3000"`
- 3 appareils avec `model = "PRO-5000"`

La page "Configurations par modèle" affichera :
```
AIRSAMPLER-3000 (5 appareils)
PRO-5000 (3 appareils)
```

### Navigation améliorée

Menu **Configurations** avec 4 sous-sections :
- **Par modèle** : Gestion des configs groupées par modèle
- **Vue des appareils** : Vue d'ensemble de tous les appareils
- **Assigner configs** : Wizard d'assignation
- **Déploiements** : Historique

## 🐛 Résolution de problèmes

### Erreur : "function get_manufacturer_models does not exist"

La migration SQL n'a pas été exécutée correctement. Réexécutez `010_simplify_config_system.sql`.

### Erreur : "column model_name does not exist"

La colonne n'a pas été ajoutée à `device_config_versions`. Vérifiez que la migration s'est bien exécutée :

```sql
ALTER TABLE device_config_versions
ADD COLUMN IF NOT EXISTS model_name VARCHAR(255) NOT NULL DEFAULT 'UNKNOWN';
```

### Aucun modèle n'apparaît

Vérifiez que vous avez des appareils avec un `model` défini :

```sql
SELECT DISTINCT model
FROM devices
WHERE manufacturer_id = 'VOTRE_MANUFACTURER_ID';
```

Si vos appareils n'ont pas de `model`, mettez-les à jour :

```sql
UPDATE devices
SET model = 'VOTRE_MODELE'
WHERE manufacturer_id = 'VOTRE_MANUFACTURER_ID';
```

### Erreur lors de l'upload de configuration

Vérifiez que le bucket Storage existe :

```sql
SELECT * FROM storage.buckets WHERE id = 'device-configs';
```

Si absent, exécutez `009_storage_device_configs.sql`.

## 🔙 Rollback (si nécessaire)

Si vous devez revenir en arrière, vous pouvez restaurer votre backup :

1. Allez dans **Supabase Dashboard > Database > Backups**
2. Sélectionnez le backup créé avant la migration
3. Cliquez sur "Restore"

⚠️ **Attention** : Cela annulera TOUTES les modifications faites après le backup.

## ✅ Checklist de migration

- [ ] Backup de la base de données créé
- [ ] Migration SQL `010_simplify_config_system.sql` exécutée
- [ ] Fonctions SQL testées (`get_manufacturer_models`, `get_devices_with_config`)
- [ ] Application redémarrée (`npm run dev`)
- [ ] Page "Configurations par modèle" accessible et fonctionnelle
- [ ] Page "Vue des appareils" affiche correctement les données
- [ ] Wizard d'assignation fonctionne (3 étapes)
- [ ] Upload de configuration fonctionne
- [ ] Déploiement vers appareils fonctionne

## 📝 Notes importantes

1. **Compatibilité MQTT** : Le système de déploiement MQTT reste inchangé et fonctionne avec le nouveau système.

2. **Données existantes** : Si vous aviez des configurations dans l'ancien système, vous devrez peut-être les recréer manuellement.

3. **Performance** : Le nouveau système est plus rapide car il évite les jointures complexes avec `device_models`.

4. **Flexibilité** : Vous pouvez maintenant avoir n'importe quel nom de modèle sans créer manuellement une entrée.

## 🚀 Prochaines étapes

Une fois la migration terminée :

1. Testez l'upload d'une configuration pour un de vos modèles
2. Utilisez le wizard pour assigner la configuration à un appareil
3. Vérifiez dans l'historique des déploiements que tout fonctionne

## 💡 Support

Si vous rencontrez des problèmes :
1. Vérifiez les logs de la console du navigateur (F12)
2. Vérifiez les logs serveur Next.js
3. Consultez ce document de migration
4. Vérifiez que toutes les étapes ont été suivies

---

**Durée estimée de la migration** : 10-15 minutes

**Impact sur les utilisateurs** : Aucun (si migration effectuée correctement)
