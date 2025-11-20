# Simulateur d'Appareil Legend'AIR

Ce simulateur permet de générer des données de télémétrie réalistes pour tester votre plateforme CloudCode sans avoir besoin d'appareils physiques.

## 📦 Installation

### 1. Installer les dépendances Python

```bash
cd /Users/fareskerkeni/Desktop/claude_code/simulator
pip3 install -r requirements.txt
```

### 2. Configuration Supabase

Copier le fichier .env.example et le renommer en .env :

```bash
cp .env.example .env
```

Puis éditer `.env` avec vos credentials Supabase :

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

⚠️ **Important** : Utilisez la **Service Role Key**, pas l'anon key !

## 🚀 Utilisation

Il existe deux simulateurs :

### 1. Simulateur Basique (Génération SQL uniquement)

Génère des données et crée des fichiers SQL :

```bash
python3 device_simulator.py
```

### 2. Simulateur MQTT + Supabase (RECOMMANDÉ)

Se connecte réellement et insère les données dans Supabase :

```bash
# Charger les variables d'environnement
export $(cat .env | xargs)

# Lancer le simulateur
python3 mqtt_device_simulator.py
```

Par défaut, utilise l'appareil **LGD_250031** (ID: `6b5d6c30-9ab8-11f0-916d-9d77806122a7`).

### 3. Utiliser un appareil spécifique

```bash
# Avec device_id et serial_number
python3 mqtt_device_simulator.py <device_id> <serial_number>

# Exemple
python3 mqtt_device_simulator.py '01aa0fb0-9157-11f0-916d-9d77806122a7' 'LGD_250088'
```

## 📊 Données Simulées

Le simulateur génère les données suivantes toutes les **10 secondes** :

- **🌡️ Température** : 15-30°C (avec variations naturelles)
- **💧 Humidité** : 30-70% (avec variations naturelles)
- **🌪️ Pression atmosphérique** : 980-1050 hPa
- **💨 Débit d'air** : 10-100 L/min
- **🔋 Niveau de batterie** : 0-100% (diminue progressivement)
- **📍 Position GPS** : Autour de Paris (avec micro-déplacements)
- **🌫️ Qualité de l'air (AQI)** : 0-500
- **⚫ Comptage de particules** : 0-10000

## ⚠️ Alertes Automatiques

Le simulateur génère automatiquement des alertes lorsque :

| Type | Condition | Sévérité |
|------|-----------|----------|
| `t-h` | Température > 30°C | Critique |
| `t-l` | Température < 15°C | Non-critique |
| `h-h` | Humidité > 70% | Non-critique |
| `h-l` | Humidité < 30% | Non-critique |
| `lb` | Batterie < 20% | Critique |
| `f-l` | Débit < 10 L/min | Critique |

## 📝 Fichiers SQL Générés

Au premier envoi, le simulateur génère un fichier SQL :
```
telemetry_LGD_250031.sql
```

Ce fichier contient les commandes SQL pour :
- Insérer la télémétrie dans `device_telemetry`
- Créer les alertes dans `device_alerts`
- Mettre à jour le statut de l'appareil dans `devices`

## 🔧 Configuration

Vous pouvez modifier les paramètres dans le code :

```python
# Dans la fonction main()
interval = 5      # Intervalle entre chaque envoi (secondes)
duration = None   # Durée totale (None = infini)
```

## 📋 Exemple de Sortie

```
============================================================
🔹 Appareil: LGD_250031
🕐 Timestamp: 2025-01-14 15:30:45
============================================================
🌡️  Température: 22.35°C
💧 Humidité: 47.20%
🌪️  Pression: 1013.80 hPa
💨 Débit d'air: 28.50 L/min
🔋 Batterie: 99.85%
📍 Position: 48.856712, 2.352245
🌫️  Qualité de l'air (AQI): 125
⚫ Particules: 3420

✅ Aucune alerte
============================================================
```

## 🛠️ Intégration avec Supabase

Pour injecter les données dans votre base de données :

### Option 1 : Import SQL manuel
```bash
# Copier le contenu du fichier SQL généré
cat telemetry_LGD_250031.sql

# Dans Supabase SQL Editor, coller et exécuter
```

### Option 2 : Script d'import automatique (à venir)
Nous pouvons créer un script qui insère directement les données via l'API Supabase.

## 📱 Appareils Disponibles

Voici quelques appareils que vous pouvez simuler :

- `LGD_250031` (LGD_021)
- `LGD_250088` (PM-527)
- `LGD_250074` (PM-439)
- `LGD_250092` (PM-423)
- `LGD_250121` (PM-438)

## ⏹️ Arrêter le Simulateur

Appuyez sur `Ctrl+C` pour arrêter proprement la simulation.

## 🔌 Fonctionnement du Simulateur MQTT + Supabase

### Ce que fait le simulateur :

1. **Connexion** 🟢
   - Marque l'appareil comme `online` dans la table `devices`
   - Crée un événement `CONNECTED` dans `device_lifecycle_events`
   - Met à jour `last_connect_time` et `last_activity_time`

2. **Envoi de Télémétrie** 📡
   - Insère les données dans `device_telemetry`
   - Met à jour `last_seen` et `location` de l'appareil
   - Met à jour `last_activity_time`

3. **Gestion des Alertes** ⚠️
   - Vérifie automatiquement les seuils
   - Crée des alertes dans `device_alerts` si dépassement
   - Alertes avec `is_acknowledged = false` par défaut

4. **Déconnexion** 🔴
   - Marque l'appareil comme `offline`
   - Crée un événement `DISCONNECTED`
   - Met à jour `last_disconnect_time`

### Données insérées en temps réel :

| Table | Fréquence | Données |
|-------|-----------|---------|
| `device_telemetry` | 10s | Température, humidité, pression, débit, batterie, GPS, AQI, particules |
| `device_alerts` | Si seuil dépassé | Type d'alerte, sévérité, message, données |
| `devices` | 10s | Status, last_seen, location, activity_time |
| `device_lifecycle_events` | Au démarrage/arrêt | CONNECTED, DISCONNECTED |

## 🔄 Développements Futurs

1. ✅ **Connexion Supabase directe** : Implémenté !
2. ⏳ **Simulateur Multi-Appareils** : Simuler plusieurs appareils en parallèle
3. ⏳ **Scénarios de Test** : Pannes, maintenance, calibration
4. ⏳ **Interface Web de Contrôle** : Dashboard pour contrôler les simulateurs
5. ⏳ **MQTT Réel** : Intégration avec un broker MQTT externe
