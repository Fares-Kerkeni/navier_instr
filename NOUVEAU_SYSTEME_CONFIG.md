# Nouveau système de configuration - Basé sur devices.model

## 🎯 Objectif

Simplifier le système en utilisant le champ `model` existant dans la table `devices` au lieu de créer une table `device_models` séparée.

## 📊 Architecture simplifiée

### Tables utilisées

1. **devices** (existante)
   - Champ `model` : texte libre (ex: "AIRSAMPLER-3000", "PRO-5000")

2. **device_config_versions** (nouvelle - simplifiée)
   - `model_name` : correspond à `devices.model`
   - Fichiers de configuration par modèle

3. **device_config_deployments** (nouvelle)
   - Historique des déploiements

## 🔄 Nouveau flux utilisateur

### Page 1 : Configurations par modèle
**URL** : `/dashboard/manufacturer/configurations`

**Affichage** :
```
┌─────────────────────────────────────────┐
│ Configurations par modèle               │
├─────────────────────────────────────────┤
│ AIRSAMPLER-3000 (12 appareils)          │
│ ├── v1.0.0 (Stable) - 8 appareils      │
│ ├── v1.1.0 - 4 appareils               │
│ └── [+ Nouvelle version]                │
├─────────────────────────────────────────┤
│ PRO-5000 (5 appareils)                  │
│ ├── v2.0.0 (Stable) - 5 appareils      │
│ └── [+ Nouvelle version]                │
└─────────────────────────────────────────┘
```

**Actions** :
- Voir les modèles automatiquement détectés depuis `devices.model`
- Uploader une nouvelle version de config pour un modèle
- Voir combien d'appareils utilisent chaque version

### Page 2 : Vue des appareils
**URL** : `/dashboard/manufacturer/devices/configs`

**Affichage** :
```
┌──────────────────────────────────────────────────────────┐
│ Appareils et configurations                              │
├──────────────────────────────────────────────────────────┤
│ Filtrer par modèle: [Tous] [AIRSAMPLER-3000] [PRO-5000] │
├──────────────────────────────────────────────────────────┤
│ Appareil      │ Modèle          │ Config actuelle       │
├───────────────┼─────────────────┼───────────────────────┤
│ AIR-001       │ AIRSAMPLER-3000 │ v1.0.0               │
│ LAB-002       │ AIRSAMPLER-3000 │ v1.1.0               │
│ PRO-003       │ PRO-5000        │ v2.0.0               │
│ AIR-004       │ AIRSAMPLER-3000 │ Aucune               │
└──────────────────────────────────────────────────────────┘
```

**Actions** :
- Voir tous les appareils
- Filtrer par modèle
- Voir quelle config est déployée sur chaque appareil
- Action rapide : "Mettre à jour vers version stable"

### Page 3 : Assigner configurations
**URL** : `/dashboard/manufacturer/configurations/assign`

**Affichage** :
```
┌─────────────────────────────────────────┐
│ Assigner une configuration              │
├─────────────────────────────────────────┤
│ 1. Sélectionner le modèle               │
│    ○ AIRSAMPLER-3000 (12 appareils)    │
│    ○ PRO-5000 (5 appareils)            │
│                                         │
│ 2. Sélectionner la version              │
│    ○ v1.0.0 (Stable)                   │
│    ○ v1.1.0 (Beta)                     │
│                                         │
│ 3. Sélectionner les appareils           │
│    ☑ AIR-001 (Labo Nord)               │
│    ☑ AIR-004 (Labo Sud)                │
│    ☐ LAB-002 (Labo Est)                │
│                                         │
│    [Tout sélectionner] [Déployer]      │
└─────────────────────────────────────────┘
```

## 🔧 Changements techniques nécessaires

1. **Supprimer** `device_models` (trop complexe)
2. **Simplifier** `device_config_versions` :
   - Utiliser `model_name` (VARCHAR) au lieu de `model_id`
   - Se baser sur `devices.model`

3. **Nouvelle page** : Vue des appareils avec configs
4. **Nouvelle page** : Assistant d'assignation

## ✅ Avantages

- ✅ Plus simple : utilise les données existantes
- ✅ Plus intuitif : suit le modèle des appareils
- ✅ Pas besoin de créer des "modèles" manuellement
- ✅ Détection automatique des modèles depuis les appareils
- ✅ Workflow en 3 étapes clair

## 🚀 Voulez-vous que je refactorise le système avec cette approche ?
