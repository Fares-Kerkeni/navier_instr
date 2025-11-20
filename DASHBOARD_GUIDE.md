# 🎨 Guide du Dashboard Cloud Code

## 🎉 Nouveau Dashboard Amélioré !

Votre dashboard a été complètement amélioré avec de nouvelles fonctionnalités impressionnantes !

## ✨ Nouvelles Fonctionnalités

### 1. 🗺️ Carte Interactive
- **Carte de France** avec tous vos appareils localisés
- **Marqueurs colorés** selon le statut :
  - 🟢 Vert = Actif
  - ⚪ Gris = Hors ligne
  - 🟠 Orange = Maintenance
  - 🔴 Rouge = Erreur
- **Popups informatifs** au clic sur chaque appareil :
  - Nom de l'appareil
  - Statut
  - Niveau de batterie
  - Dernière activité
  - Coordonnées GPS

### 2. 📊 Graphiques en Temps Réel
- **Graphique multi-lignes** affichant :
  - Température (°C) en rouge
  - Pression (hPa) en bleu
  - Débit d'air (L/min) en vert
- **Données des dernières 24 heures**
- **Tooltip interactif** au survol

### 3. 📱 Liste des Appareils
- **Vue détaillée** de tous les appareils
- **Informations affichées** :
  - Nom et numéro de série
  - Statut avec badge coloré
  - Localisation
  - Niveau de batterie (avec couleur selon le niveau)
  - Dernière connexion (date et heure)
- **Design moderne** avec hover effects

### 4. 📈 Statistiques Améliorées
4 cartes avec bordures colorées :
- **Appareils actifs** (vert) : 3 appareils (60% de la flotte)
- **Hors ligne** (gris) : 1 appareil
- **En maintenance** (orange) : 1 appareil
- **Mesures collectées** (bleu) : 125 mesures sur 24h

### 5. 📋 Activité Récente
Timeline des derniers événements :
- **Points colorés** selon le type d'événement
- **Timestamp** pour chaque événement
- **Hover effect** pour une meilleure UX

## 🎯 Données de Démonstration

Le dashboard inclut **5 appareils de test** répartis en France :

| Appareil | Ville | Statut | Batterie |
|----------|-------|--------|----------|
| Appareil Paris 01 | Paris | ✅ Actif | 87% |
| Appareil Lyon 02 | Lyon | ✅ Actif | 92% |
| Appareil Marseille 03 | Marseille | 🔧 Maintenance | 45% |
| Appareil Toulouse 04 | Toulouse | ⚪ Hors ligne | 12% |
| Appareil Nice 05 | Nice | ✅ Actif | 78% |

## 🚀 Comment Voir le Dashboard

### Étape 1 : Installer les dépendances

Si ce n'est pas déjà fait :

\`\`\`bash
# Corriger les permissions npm
sudo chown -R $(whoami) ~/.npm

# Installer les dépendances
npm install
\`\`\`

### Étape 2 : Démarrer l'application

\`\`\`bash
npm run dev
\`\`\`

### Étape 3 : Se connecter

1. Aller sur [http://localhost:3000](http://localhost:3000)
2. Cliquer sur "Se connecter"
3. Créer un utilisateur dans Supabase (voir START_HERE.md)
4. Se connecter avec vos identifiants

### Étape 4 : Explorer le Dashboard

Une fois connecté, vous verrez :
- 🗺️ La carte interactive avec les 5 appareils
- 📊 Le graphique des mesures
- 📱 La liste détaillée des appareils
- 📈 Les statistiques en temps réel
- 📋 L'activité récente

## 🎨 Composants Créés

Voici les nouveaux composants créés pour le dashboard :

### 1. `DeviceMap` ([components/dashboard/device-map.tsx](components/dashboard/device-map.tsx))
Carte interactive avec Leaflet :
- Import dynamique pour éviter les problèmes SSR
- Marqueurs personnalisés
- Popups avec informations détaillées
- Légende des couleurs
- Centre automatique basé sur les appareils

### 2. `DeviceChart` ([components/dashboard/device-chart.tsx](components/dashboard/device-chart.tsx))
Graphique de mesures avec Recharts :
- Graphique multi-lignes
- 3 métriques simultanées
- Tooltip personnalisé
- Format de date français
- Responsive

### 3. `DeviceList` ([components/dashboard/device-list.tsx](components/dashboard/device-list.tsx))
Liste des appareils :
- Cartes cliquables avec hover
- Badges de statut colorés
- Indicateur de batterie avec couleur
- Date et heure formatées
- Layout responsive

## 🔧 Personnalisation

### Modifier les Appareils de Test

Éditez [components/dashboard/dashboard-content.tsx](components/dashboard/dashboard-content.tsx) ligne 19 :

\`\`\`typescript
const mockDevices = [
  {
    id: '1',
    name: 'Mon Appareil',
    serial_number: 'SN-2024-XXX',
    status: 'active',
    latitude: 48.8566,
    longitude: 2.3522,
    location: 'Ma Ville',
    battery_level: 87,
    last_seen: new Date().toISOString()
  },
  // Ajoutez vos appareils ici
]
\`\`\`

### Changer les Couleurs de la Carte

Éditez [app/globals.css](app/globals.css) :

\`\`\`css
:root {
  --primary: 221.2 83.2% 53.3%; /* Couleur principale */
  /* ... */
}
\`\`\`

### Ajouter des Métriques au Graphique

Éditez [components/dashboard/device-chart.tsx](components/dashboard/device-chart.tsx) :

\`\`\`typescript
<Line
  type="monotone"
  dataKey="votre_metrique"
  stroke="#couleur"
  name="Nom de la métrique"
  strokeWidth={2}
/>
\`\`\`

## 📱 Responsive Design

Le dashboard est entièrement responsive :
- **Desktop** : Grille 2 colonnes pour carte + graphique
- **Tablet** : Grille 1 colonne avec éléments empilés
- **Mobile** : Layout vertical optimisé

## 🎯 Prochaines Améliorations Possibles

- [ ] Filtres par statut/localisation
- [ ] Export de données (CSV, PDF)
- [ ] Alertes en temps réel
- [ ] Mode sombre
- [ ] Zoom sur la carte
- [ ] Clustering de marqueurs
- [ ] Graphiques personnalisables
- [ ] Notifications push
- [ ] Rapports automatiques

## 🐛 Dépannage

### La carte ne s'affiche pas

Vérifiez que Leaflet est bien importé dynamiquement (déjà fait dans le code).

### Les graphiques ne s'affichent pas

Vérifiez que Recharts est installé :
\`\`\`bash
npm list recharts
\`\`\`

### Erreur "Module not found: leaflet"

Installez Leaflet :
\`\`\`bash
npm install leaflet react-leaflet @types/leaflet
\`\`\`

## 📚 Documentation des Librairies

- **Leaflet** : [leafletjs.com](https://leafletjs.com/)
- **React Leaflet** : [react-leaflet.js.org](https://react-leaflet.js.org/)
- **Recharts** : [recharts.org](https://recharts.org/)

## 🎉 Félicitations !

Vous avez maintenant un dashboard professionnel et interactif !

**Amusez-vous bien avec Cloud Code ! 🚀**

---

*Pour toute question, consultez [README.md](README.md) ou [START_HERE.md](START_HERE.md)*
