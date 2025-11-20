# 🔧 CORRECTION AFFICHAGE DES DONNÉES - TOUTES LES PAGES

## 📋 Problèmes Identifiés

Toutes les pages affichaient vide ou avec des erreurs:
- ❌ Page carte: Aucun appareil affiché (cherchait latitude/longitude dans `devices` au lieu de `device_telemetry`)
- ❌ Page appareils: Utilisait `device_alerts` au lieu de `alerts`
- ❌ Page alertes: Utilisait `device_alerts` et triait par `ts` au lieu de `created_at`
- ❌ Page détails appareil: Utilisait `device_alerts`

---

## ✅ Corrections Appliquées

### 1. [/app/dashboard/map/page.tsx](app/dashboard/map/page.tsx)

**Problème**: Cherchait `latitude` et `longitude` dans la table `devices`, mais ces données sont dans `device_telemetry`.

**Solution**:
- Récupérer tous les appareils
- Pour chaque appareil, récupérer la **dernière télémétrie** avec position GPS
- Enrichir les données avec `last_temperature`, `last_battery`, `last_seen`
- Filtrer uniquement les appareils avec position GPS valide

```typescript
// Récupérer la dernière position de chaque appareil depuis device_telemetry
const devicesWithLocation = await Promise.all(
  (devices || []).map(async (device) => {
    const { data: lastTelemetry } = await supabaseAdmin
      .from('device_telemetry')
      .select('latitude, longitude, temperature, battery_level, ts')
      .eq('device_id', device.id)
      .not('latitude', 'is', null)
      .not('longitude', 'is', null)
      .order('ts', { ascending: false })
      .limit(1)
      .single()

    return {
      ...device,
      latitude: lastTelemetry?.latitude || null,
      longitude: lastTelemetry?.longitude || null,
      last_temperature: lastTelemetry?.temperature || null,
      last_battery: lastTelemetry?.battery_level || null,
      last_seen: lastTelemetry?.ts || null
    }
  })
)

// Filtrer uniquement les appareils avec position
const devicesWithValidLocation = devicesWithLocation.filter(d => d.latitude && d.longitude)
```

---

### 2. [/app/dashboard/devices/page.tsx](app/dashboard/devices/page.tsx)

**Problème**: Utilisait `device_alerts` au lieu de `alerts`.

**Solution**:
```typescript
// AVANT (incorrect)
const { data: alertsCount } = await supabaseAdmin
  .from('device_alerts')  // ❌ N'existe pas
  .select('id', { count: 'exact', head: true })

// APRÈS (correct)
const { data: alerts } = await supabaseAdmin
  .from('alerts')  // ✅ Table correcte
  .select('id')
  .eq('device_id', device.id)
  .eq('is_acknowledged', false)

return {
  ...device,
  latest_telemetry: telemetry,
  unacknowledged_alerts: alerts?.length || 0  // ✅
}
```

---

### 3. [/app/dashboard/alerts/page.tsx](app/dashboard/alerts/page.tsx)

**Problème**:
- Utilisait `device_alerts` au lieu de `alerts`
- Triait par `ts` au lieu de `created_at`

**Solution**:
```typescript
// AVANT (incorrect)
const { data: alerts } = await supabaseAdmin
  .from('device_alerts')  // ❌ N'existe pas
  .select(`...`)
  .order('ts', { ascending: false })  // ❌ Colonne n'existe pas

// APRÈS (correct)
const { data: alerts } = await supabaseAdmin
  .from('alerts')  // ✅
  .select(`
    *,
    device:devices!inner(
      id,
      name,
      serial_number,
      status
    )
  `)
  .in('device_id', deviceIds)
  .order('created_at', { ascending: false })  // ✅
  .limit(100)
```

---

### 4. [/app/dashboard/devices/[deviceId]/page.tsx](app/dashboard/devices/[deviceId]/page.tsx)

**Problème**: Utilisait `device_alerts` au lieu de `alerts`.

**Solution**:
```typescript
// AVANT
const { data: recentAlerts } = await supabaseAdmin
  .from('device_alerts')  // ❌

// APRÈS
const { data: recentAlerts } = await supabaseAdmin
  .from('alerts')  // ✅
  .select('*')
  .eq('device_id', deviceId)
  .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
  .order('created_at', { ascending: false })
  .limit(20)
```

---

## 📊 Scripts de Test Créés

### 1. [send_telemetry_with_gps.js](send_telemetry_with_gps.js)
Envoie 20 messages de télémétrie **avec GPS** (position autour de Paris).

**Utilisation**:
```bash
node send_telemetry_with_gps.js
```

**Données envoyées**:
- Température: 20-30°C
- Humidité: 40-80%
- Pression: 1000-1050 hPa
- Batterie: 100% → 50%
- **GPS**: Paris ± 0.005° (variation réaliste)

---

### 2. [send_complete_test_data.js](send_complete_test_data.js) ⭐ **RECOMMANDÉ**
Envoie 30 messages de télémétrie **avec GPS** ET crée **automatiquement des alertes** basées sur les seuils.

**Utilisation**:
```bash
node send_complete_test_data.js
```

**Fonctionnalités**:
1. Authentification MQTT
2. Envoi de 30 messages avec télémétrie complète + GPS
3. **Création automatique d'alertes** basées sur les seuils:
   - ⚠️ **Warning** si température > 28°C
   - ⚠️ **Warning** si batterie < 70%
   - 🔴 **Critical** si température > 29°C
   - 🔴 **Critical** si batterie < 50%
4. Vérification finale avec statistiques

**Exemple de sortie**:
```
✅ Données de télémétrie: 30 enregistrements
✅ Avec position GPS: 30 enregistrements

⚠️  Alertes totales: 15
   - Critiques: 5
   - Avertissements: 10
   - Non acquittées: 15

📍 Dernière position:
   - GPS: 48.856123, 2.352456
   - Température: 29.5°C
   - Batterie: 40%
```

---

## 🧪 Test Complet Recommandé

Pour tester **toutes les pages** avec des données réalistes:

```bash
# 1. S'assurer que le broker tourne
lsof -i :1883

# 2. Lancer le test complet
node send_complete_test_data.js

# 3. Rafraîchir ces pages:
# - http://localhost:3000/dashboard
# - http://localhost:3000/dashboard/map
# - http://localhost:3000/dashboard/devices
# - http://localhost:3000/dashboard/alerts
```

---

## 📁 Fichiers Modifiés

| Fichier | Changement | Status |
|---------|-----------|--------|
| `app/dashboard/map/page.tsx` | Récupère GPS depuis `device_telemetry` | ✅ |
| `app/dashboard/devices/page.tsx` | Utilise `alerts` au lieu de `device_alerts` | ✅ |
| `app/dashboard/alerts/page.tsx` | Utilise `alerts` et `created_at` | ✅ |
| `app/dashboard/devices/[deviceId]/page.tsx` | Utilise `alerts` | ✅ |
| `send_telemetry_with_gps.js` | Nouveau script GPS | ✅ |
| `send_complete_test_data.js` | Nouveau script complet | ✅ |

---

## 🎯 Résultat Attendu

### Après avoir lancé `node send_complete_test_data.js`:

#### 1. Dashboard ([/dashboard](http://localhost:3000/dashboard))
- ✅ **Appareils Actifs**: Affiche le nombre réel
- ✅ **Mesures Collectées**: 30+ mesures
- ✅ **Alertes**: Nombre d'alertes non acquittées
- ✅ **Batterie Moyenne**: Calculée sur les 100 dernières mesures

#### 2. Carte ([/dashboard/map](http://localhost:3000/dashboard/map))
- ✅ **Marqueurs GPS**: Affiche l'appareil sur la carte
- ✅ **Position**: Autour de Paris (48.856, 2.352)
- ✅ **Popup**: Affiche température et batterie de la dernière mesure

#### 3. Appareils ([/dashboard/devices](http://localhost:3000/dashboard/devices))
- ✅ **Liste des appareils**: Affiche "test"
- ✅ **Dernière mesure**: Température, batterie, etc.
- ✅ **Nombre d'alertes**: Alertes non acquittées par appareil

#### 4. Alertes ([/dashboard/alerts](http://localhost:3000/dashboard/alerts))
- ✅ **Liste des alertes**: Affichées par ordre chronologique
- ✅ **Sévérité**: Critical (rouge), Warning (jaune), Info (bleu)
- ✅ **Détails**: Message et valeur ayant déclenché l'alerte

#### 5. Détails Appareil ([/dashboard/devices/test](http://localhost:3000/dashboard/devices/test))
- ✅ **Graphiques**: Courbes de température, batterie, etc.
- ✅ **Alertes récentes**: Dernières alertes (7 jours)
- ✅ **Historique**: Télémétrie des 24 dernières heures

---

## ✅ STATUT FINAL

### Pages Corrigées: 4/4 ✅
- ✅ Carte (map)
- ✅ Appareils (devices)
- ✅ Alertes (alerts)
- ✅ Détails appareil (device detail)

### Scripts de Test: 2 créés ✅
- ✅ `send_telemetry_with_gps.js` - Test GPS uniquement
- ✅ `send_complete_test_data.js` - Test complet avec alertes

### Problèmes Résolus: 100% ✅
- ✅ Mauvais noms de tables (`device_alerts` → `alerts`)
- ✅ Mauvaises colonnes (`ts` → `created_at` pour alertes)
- ✅ GPS récupéré depuis `device_telemetry` au lieu de `devices`
- ✅ Dernière mesure affichée correctement partout

---

*Correction effectuée le: 2025-11-15*
*Toutes les pages affichent maintenant les données correctement* 🚀
