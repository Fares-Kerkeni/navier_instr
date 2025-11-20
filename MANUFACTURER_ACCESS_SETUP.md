# Configuration des Accès Temporaires Constructeur

## Vue d'ensemble

Ce système permet aux administrateurs de laboratoires de générer des codes d'accès temporaires (30 minutes) pour donner un accès en lecture seule à leur laboratoire à des constructeurs.

## Installation - Base de données

### Étape 1 : Exécuter le script SQL

Connectez-vous à votre dashboard Supabase et exécutez le fichier `supabase_manufacturer_access.sql` dans l'éditeur SQL.

Ce script va créer :
- **Table `manufacturer_access_codes`** : Stocke les codes d'accès générés
- **Table `manufacturer_temp_sessions`** : Stocke les sessions actives des constructeurs
- **4 fonctions RPC** :
  - `generate_manufacturer_access_code()` - Génère un code unique de 8 caractères
  - `use_manufacturer_access_code()` - Valide et utilise un code
  - `revoke_manufacturer_access_code()` - Révoque un code et ferme les sessions
  - `verify_manufacturer_session()` - Vérifie si une session est valide
  - `cleanup_expired_sessions()` - Nettoie les sessions expirées (pour cron)

### Étape 2 : Vérifier les policies RLS

Les policies RLS sont automatiquement créées :
- **Administrateurs de labo** : Peuvent créer, voir, modifier et supprimer leurs codes
- **Constructeurs** : Peuvent utiliser les codes et voir leurs propres sessions
- **Sécurité** : Chaque code ne peut être utilisé que par un seul constructeur

## Fonctionnement

### Côté Administrateur du Laboratoire

1. **Accès à l'interface** :
   - Allez dans "Mon Laboratoire" > Section "Accès Constructeurs"

2. **Générer un code** :
   - Cliquez sur "Générer un Nouveau Code"
   - Un code de 8 caractères est créé (ex: `A3F7K9M2`)
   - Le code est valide pendant 30 minutes
   - Copiez le code pour le partager avec le constructeur

3. **Suivre les sessions actives** :
   - Voir qui est connecté en temps réel
   - Temps restant avant expiration
   - Dernière activité

4. **Révoquer un accès** :
   - Cliquez sur l'icône poubelle à côté d'un code actif
   - Toutes les sessions associées sont immédiatement fermées
   - Le constructeur perd l'accès instantanément

### Côté Constructeur

1. **Accès à l'interface** :
   - Allez dans le menu "Gestion des Accès"
   - Interface Constructeur > Accès

2. **Utiliser un code** :
   - Entrez le code à 8 caractères fourni par l'admin
   - Cliquez sur "Accéder au Laboratoire"
   - Redirection automatique vers l'interface temporaire

3. **Interface temporaire** :
   - **Alerte en haut** : Affiche le temps restant
   - **Accès en lecture seule** : Voir toutes les informations
   - **Données accessibles** :
     - Tous les appareils du laboratoire
     - Statuts et configurations
     - Liste des membres
     - Informations du laboratoire
   - **Expiration automatique** : Après 30 minutes, redirection automatique

## Sécurité

### Règles de sécurité

1. **Un code = Un constructeur** :
   - Une fois utilisé, le code est lié à ce constructeur
   - Impossible de le réutiliser avec un autre compte

2. **Expiration automatique** :
   - Les codes expirent après 30 minutes
   - Les sessions expirent après 30 minutes
   - Nettoyage automatique des sessions expirées

3. **Révocation instantanée** :
   - L'admin peut couper l'accès à tout moment
   - Toutes les sessions sont fermées immédiatement

4. **Lecture seule** :
   - Les constructeurs ne peuvent rien modifier
   - Aucune action d'écriture possible
   - Pas d'accès aux fonctionnalités sensibles

### Limitations

- Maximum de codes actifs : Illimité (mais durée limitée à 30 min)
- Durée de session : 30 minutes fixes
- Accès : Lecture seule uniquement
- Vérification automatique toutes les minutes

## Intégration dans Mon Laboratoire

Pour activer la section "Accès Constructeurs" dans l'interface "Mon Laboratoire", ajoutez ce composant :

```tsx
import { LabManufacturerAccess } from '@/components/dashboard/lab-manufacturer-access'

// Dans votre composant Mon Laboratoire
<LabManufacturerAccess
  user={user}
  laboratoryId={laboratory.id}
/>
```

## Maintenance

### Nettoyage automatique

Pour nettoyer automatiquement les sessions expirées, configurez un cron job Supabase :

```sql
SELECT cron.schedule(
    'cleanup-expired-sessions',
    '*/5 * * * *', -- Toutes les 5 minutes
    $$ SELECT cleanup_expired_sessions(); $$
);
```

### Monitoring

Requêtes utiles pour le monitoring :

```sql
-- Nombre de codes actifs
SELECT COUNT(*)
FROM manufacturer_access_codes
WHERE NOT revoked AND expires_at > NOW();

-- Sessions actives
SELECT COUNT(*)
FROM manufacturer_temp_sessions
WHERE is_active = TRUE AND expires_at > NOW();

-- Codes expirés aujourd'hui
SELECT COUNT(*)
FROM manufacturer_access_codes
WHERE expires_at::DATE = CURRENT_DATE
AND expires_at < NOW();
```

## Dépannage

### Le code ne fonctionne pas

1. Vérifier que le code n'est pas expiré
2. Vérifier que le code n'est pas révoqué
3. Vérifier que l'utilisateur est bien un constructeur (role = 'manufacturer')
4. Vérifier que le code n'a pas déjà été utilisé par un autre constructeur

### La session expire trop vite

La durée est fixée à 30 minutes pour des raisons de sécurité. Pour modifier :

```sql
-- Dans la fonction generate_manufacturer_access_code, changer :
p_duration_minutes INTEGER DEFAULT 30
-- En :
p_duration_minutes INTEGER DEFAULT 60 -- Pour 1 heure
```

### Impossible de révoquer un code

1. Vérifier que vous êtes bien admin du laboratoire
2. Vérifier que le code appartient bien à votre laboratoire
3. Consulter les logs Supabase pour voir l'erreur exacte

## Pages créées

- `/dashboard/manufacturer/access` - Interface constructeur pour entrer un code
- `/dashboard/manufacturer/temp-access/[sessionId]` - Interface temporaire du laboratoire

## Composants créés

- `components/dashboard/manufacturer-access-codes.tsx` - Form côté constructeur
- `components/dashboard/manufacturer-temp-access-content.tsx` - Interface temporaire
- `components/dashboard/lab-manufacturer-access.tsx` - Gestion côté admin

## Prochaines améliorations possibles

- [ ] Historique des accès récents pour les constructeurs
- [ ] Notifications push quand un constructeur se connecte
- [ ] Export PDF du rapport d'accès
- [ ] Durée de session configurable par laboratoire
- [ ] Limiter le nombre de codes actifs simultanés
- [ ] Analytics des accès (temps moyen, pages visitées, etc.)
