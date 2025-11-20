# Nouvelles Fonctionnalités Implémentées

## 1. Mode Dark/Light ✅

### Fonctionnement
- Bouton de toggle dans le header de la sidebar (☀️/🌙)
- Sauvegarde automatique de la préférence dans localStorage
- Détection automatique de la préférence système au premier chargement
- Transition fluide entre les modes

### Utilisation
1. Cliquez sur le bouton soleil/lune dans le header de la sidebar
2. Le thème change instantanément
3. La préférence est sauvegardée automatiquement
4. Au prochain chargement, votre choix est restauré

### Fichiers Créés
- [lib/context/theme-context.tsx](lib/context/theme-context.tsx) - Context Provider pour le thème
- Classes dark mode ajoutées partout dans les composants dashboard

## 2. Interface Constructeur ✅

### Accès
- Disponible pour les utilisateurs avec `role = 'manufacturer'`
- Route: `/dashboard/manufacturer`
- Lien visible uniquement pour les constructeurs (🏭 Constructeur)

### Fonctionnalités

#### A. Ajout d'Appareils par Numéro de Série
**Interface:**
- Bouton "+ Nouvel Appareil" en haut à droite
- Formulaire avec champs:
  - Numéro de Série (requis) - Ex: `SN-2024-001`
  - Nom de l'Appareil - Ex: `Appareil Paris 01`
  - Modèle - Ex: `AirSampler Pro 3000`
  - Version Firmware - Ex: `1.0.0`

**Process:**
1. Le constructeur remplit le formulaire
2. Clic sur "Ajouter l'Appareil"
3. L'appareil est créé avec `status = 'offline'`
4. L'appareil apparaît dans la liste "Non Assignés"

#### B. Assignation d'Appareils aux Laboratoires
**Interface:**
- Section "Appareils Non Assignés"
- Pour chaque appareil:
  - Dropdown pour sélectionner un laboratoire
  - Bouton "Assigner" pour valider

**Process:**
1. Le constructeur sélectionne un laboratoire dans la liste
2. Clic sur "Assigner"
3. L'appareil est assigné au laboratoire (`laboratory_id`)
4. Le laboratoire peut maintenant l'importer dans son parc

#### C. Retrait d'Assignation
**Interface:**
- Section "Appareils Assignés"
- Bouton "Retirer" pour chaque appareil assigné

**Process:**
1. Clic sur "Retirer"
2. Confirmation requise
3. L'appareil redevient non assigné (`laboratory_id = NULL`)
4. Le laboratoire ne voit plus l'appareil

### Statistiques
L'interface affiche 3 cartes:
- **Total Appareils**: Nombre total d'appareils créés
- **Non Assignés**: Appareils disponibles pour assignation
- **Assignés**: Appareils déjà assignés à des laboratoires

### Fichiers Créés
- [app/dashboard/manufacturer/page.tsx](app/dashboard/manufacturer/page.tsx)
- [components/dashboard/manufacturer-page-content.tsx](components/dashboard/manufacturer-page-content.tsx)

## 3. Logique d'Ajout d'Appareils pour Administrateurs Laboratoire

### Fonctionnement Existant
Les admins de laboratoire peuvent déjà:
1. Accéder à `/dashboard/devices/manage`
2. Voir les appareils disponibles (assignés à leur labo par le constructeur)
3. Les importer dans leur parc
4. Les exporter (retourner au constructeur)

### Nouveau Flux Complet

#### Étape 1: Constructeur Crée l'Appareil
```
Constructeur → Interface Constructeur
→ "+ Nouvel Appareil"
→ Remplit: S/N, Nom, Modèle, Firmware
→ Appareil créé (laboratory_id = NULL, status = 'offline')
```

#### Étape 2: Constructeur Assigne au Laboratoire
```
Constructeur → Interface Constructeur
→ Section "Non Assignés"
→ Sélectionne un laboratoire
→ Clic "Assigner"
→ Appareil assigné (laboratory_id = lab_id)
```

#### Étape 3: Admin Lab Importe l'Appareil
```
Admin Lab → /dashboard/devices/manage
→ Voit l'appareil dans "Disponibles"
→ Sélectionne l'appareil
→ Clic "Importer"
→ Appareil dans le parc du labo
```

#### Étape 4: Tous les Membres Voient l'Appareil
```
Membres du Lab → /dashboard/devices
→ Voient l'appareil
→ Peuvent consulter les données
→ Peuvent créer des rapports
```

## 4. Système de Configuration des Appareils

### Champs de Configuration Disponibles
Lors de l'ajout d'un appareil, le constructeur peut définir:

1. **Numéro de Série** (serial_number)
   - Identifiant unique de l'appareil
   - Format: `SN-YYYY-XXX` (ex: `SN-2024-001`)

2. **Nom** (name)
   - Nom personnalisé pour l'appareil
   - Par défaut: "Appareil {serial_number}"

3. **Modèle** (model)
   - Modèle de l'appareil
   - Ex: `AirSampler Pro 3000`

4. **Version Firmware** (firmware_version)
   - Version actuelle du firmware
   - Format: `X.Y.Z` (ex: `1.0.0`)

5. **Statut** (status)
   - Défini automatiquement à 'offline' lors de la création
   - Peut être: 'active', 'offline', 'maintenance', 'error'

### Configuration Automatique
Lors de la création:
- `created_at`: Timestamp automatique
- `updated_at`: Timestamp automatique
- `status`: 'offline' par défaut
- `laboratory_id`: NULL (non assigné)
- `manufacturer_id`: NULL (sera implémenté)

### Configuration Future (À Implémenter)
- Localisation GPS (latitude, longitude)
- Niveau de batterie
- Paramètres de prélèvement
- Calibration
- Maintenance programmée

## 5. Prochaine Étape: MQTT pour Données Réelles

### Objectif
Connecter de vrais appareils via MQTT pour recevoir:
- Données de capteurs (température, pression, humidité)
- Statut en temps réel (online/offline)
- Niveau de batterie
- Alertes

### Architecture Prévue

```
┌─────────────────┐
│   Appareil IoT  │
│  (ESP32/RPi)    │
└────────┬────────┘
         │ MQTT
         ↓
┌─────────────────┐
│  Broker MQTT    │
│ (Mosquitto)     │
└────────┬────────┘
         │ Subscribe
         ↓
┌─────────────────┐
│  Next.js API    │
│    Routes       │
└────────┬────────┘
         │ Write to DB
         ↓
┌─────────────────┐
│   Supabase      │
│  (PostgreSQL)   │
└────────┬────────┘
         │ Realtime
         ↓
┌─────────────────┐
│   Dashboard     │
│  (React UI)     │
└─────────────────┘
```

### Topics MQTT Prévus
- `devices/{device_id}/data` - Données de mesure
- `devices/{device_id}/status` - Statut (online/offline)
- `devices/{device_id}/battery` - Niveau batterie
- `devices/{device_id}/alerts` - Alertes
- `devices/{device_id}/config` - Configuration reçue

### Payload Exemple
```json
{
  "device_id": "123e4567-e89b-12d3-a456-426614174000",
  "serial_number": "SN-2024-001",
  "timestamp": "2024-11-06T15:30:00Z",
  "data": {
    "temperature": 22.5,
    "pressure": 1013.25,
    "humidity": 65.3,
    "pm25": 12.4,
    "pm10": 18.7
  },
  "status": "active",
  "battery": 87,
  "signal_strength": -65
}
```

## Résumé des Changements

### ✅ Complété
1. **Mode Dark/Light**
   - Toggle dans la sidebar
   - Persistance localStorage
   - Classes dark: appliquées partout

2. **Interface Constructeur**
   - Ajout d'appareils par numéro de série
   - Assignation aux laboratoires
   - Retrait d'assignation
   - Statistiques

3. **Logique d'Ajout d'Appareils**
   - Constructeur crée → Assigne → Lab importe
   - Gestion complète du cycle de vie

4. **Configuration Appareils**
   - S/N, Nom, Modèle, Firmware
   - Statut automatique
   - Base pour configuration avancée

### ⏳ À Venir
1. **MQTT Integration**
   - Connexion broker MQTT
   - API routes pour recevoir les données
   - Stockage en temps réel dans Supabase
   - Affichage live sur le dashboard

2. **Configuration Avancée**
   - Paramètres de prélèvement
   - Calendrier de maintenance
   - Calibration
   - Géolocalisation

3. **Simulateur d'Appareils**
   - Script Node.js pour simuler des appareils
   - Génération de données fictives réalistes
   - Test du système MQTT

## Test des Nouvelles Fonctionnalités

### Test 1: Mode Dark/Light
```bash
1. Se connecter au dashboard
2. Cliquer sur le bouton 🌙 dans le header
3. Vérifier que le thème passe en dark
4. Rafraîchir la page
5. Vérifier que le dark mode est persistant
6. Cliquer sur ☀️
7. Vérifier que le thème passe en light
```

### Test 2: Interface Constructeur
```bash
# Prérequis: Avoir un utilisateur avec role='manufacturer'

1. Se connecter en tant que constructeur
2. Vérifier le lien "🏭 Constructeur" dans la sidebar
3. Cliquer dessus
4. Cliquer "+ Nouvel Appareil"
5. Remplir: S/N=SN-2024-100, Nom=Test, Modèle=Test3000, Firmware=1.0.0
6. Cliquer "Ajouter l'Appareil"
7. Vérifier que l'appareil apparaît dans "Non Assignés"
```

### Test 3: Assignation d'Appareil
```bash
# Suite du Test 2

8. Dans la liste "Non Assignés", sélectionner un laboratoire
9. Cliquer "Assigner"
10. Vérifier que l'appareil passe dans "Assignés"
11. Vérifier le badge vert avec le nom du labo
```

### Test 4: Import par Admin Lab
```bash
1. Se connecter en tant qu'admin du labo assigné au Test 3
2. Aller sur /dashboard/devices/manage
3. Vérifier que l'appareil SN-2024-100 est dans "Disponibles"
4. Cocher l'appareil
5. Cliquer "Importer"
6. Vérifier que l'appareil est dans "Mon Laboratoire"
7. Aller sur /dashboard/devices
8. Vérifier que l'appareil apparaît dans la liste
```

### Test 5: Retrait d'Assignation
```bash
1. Retourner sur l'interface constructeur
2. Dans "Assignés", trouver SN-2024-100
3. Cliquer "Retirer"
4. Confirmer
5. Vérifier que l'appareil repasse dans "Non Assignés"
6. Se reconnecter en tant qu'admin lab
7. Vérifier que l'appareil n'est plus disponible
```

## Prochaines Sessions de Développement

### Session 1: MQTT Broker Setup
- Installer Mosquitto localement ou sur un serveur
- Configurer les topics
- Tester avec MQTT Explorer

### Session 2: API Routes MQTT
- Créer `/api/mqtt/connect`
- Créer `/api/mqtt/publish`
- Créer `/api/mqtt/subscribe`
- Gérer la persistence des données

### Session 3: Simulateur d'Appareils
- Script Node.js pour simuler des appareils
- Génération de données aléatoires mais réalistes
- Envoi via MQTT

### Session 4: Dashboard Live
- Affichage des données en temps réel
- Graphiques animés
- Notifications sur nouveaux événements
- Indicateurs de statut live

## Notes Importantes

1. **Rôles Utilisateurs**
   - `manufacturer`: Accès interface constructeur
   - `laboratory`: Accès normal laboratoire
   - `admin`: Accès administration système

2. **Workflow Appareil**
   ```
   Création → Assignation → Import → Utilisation → Export → Retrait
   ```

3. **Base de Données**
   - Tous les appareils sont dans la table `devices`
   - `laboratory_id = NULL`: Non assigné/Disponible
   - `laboratory_id = UUID`: Assigné à un labo spécifique

4. **Permissions**
   - Seuls les constructeurs peuvent créer des appareils
   - Seuls les constructeurs peuvent assigner/retirer
   - Seuls les admins lab peuvent importer/exporter
   - Tous les membres lab voient les appareils importés

Le système est maintenant prêt pour l'intégration MQTT! 🚀
