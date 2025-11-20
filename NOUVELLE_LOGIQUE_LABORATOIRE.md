# Nouvelle Logique d'Accès au Dashboard

## Changements Implémentés

### Principe de Base
**Un utilisateur DOIT être membre d'un laboratoire pour accéder au dashboard.**

Sans laboratoire, l'utilisateur ne peut accéder à aucune page du dashboard. Il est automatiquement redirigé vers une page lui permettant de créer ou rejoindre un laboratoire.

## Flux Utilisateur

### 1. Inscription (`/signup`)
L'inscription reste inchangée - l'utilisateur peut choisir:
- **Créer un laboratoire** → Devient admin automatiquement
- **Rejoindre un laboratoire** → Devient membre avec un code d'invitation

### 2. Connexion (`/login`)
Après la connexion, deux cas:

#### Cas A: Utilisateur avec Laboratoire
- ✅ Accès direct au dashboard
- ✅ Peut accéder à toutes les pages (devices, alerts, analytics, my-lab)
- ✅ Voit les appareils de son laboratoire
- ✅ Collabore avec son équipe

#### Cas B: Utilisateur sans Laboratoire
- ⚠️ Redirection automatique vers `/dashboard/join-lab`
- ❌ Aucun accès au dashboard
- ❌ Aucun accès aux autres pages
- ✅ Peut créer un nouveau laboratoire
- ✅ Peut rejoindre un laboratoire existant avec un code

### 3. Page de Jointure (`/dashboard/join-lab`)

Cette nouvelle page est affichée uniquement si l'utilisateur n'a pas de laboratoire.

**Fonctionnalités:**
- Affiche le nom de l'utilisateur connecté
- Bouton de déconnexion
- Alerte indiquant qu'une action est requise
- Deux options au choix:

  **Option 1: Créer un Laboratoire**
  - Formulaire avec nom et description
  - Génère un code d'invitation automatiquement
  - Utilisateur devient admin
  - Redirection vers dashboard après création

  **Option 2: Rejoindre un Laboratoire**
  - Champ pour saisir le code d'invitation (8 caractères)
  - Vérification du code (validité, expiration, nombre max d'utilisations)
  - Utilisateur devient membre
  - Redirection vers dashboard après jointure

## Protection des Pages

### Pages Protégées
Toutes les pages du dashboard vérifient maintenant si l'utilisateur a un laboratoire:

| Page | Route | Vérification |
|------|-------|--------------|
| Dashboard | `/dashboard` | ✅ Vérifie laboratoire |
| Devices | `/dashboard/devices` | ✅ Vérifie laboratoire |
| Device Management | `/dashboard/devices/manage` | ✅ Vérifie laboratoire + admin |
| Alerts | `/dashboard/alerts` | ✅ Vérifie laboratoire |
| Analytics | `/dashboard/analytics` | ✅ Vérifie laboratoire |
| My Lab | `/dashboard/my-lab` | ✅ (affiche message si pas de labo) |

### Code de Vérification

Chaque page dashboard inclut maintenant:

```typescript
// Vérifier si l'utilisateur a un laboratoire
const { data: userLab } = await supabase
  .from('user_laboratories')
  .select('laboratory_id')
  .eq('user_id', user.id)
  .single()

if (!userLab) {
  redirect('/dashboard/join-lab')
}
```

## Page Laboratoire - Affichage des Rôles

### Section Membres
La page `/dashboard/my-lab` affiche tous les membres avec:

**Pour chaque membre:**
- Avatar avec initiale
- Nom complet
- Email
- **Badge de rôle:**
  - 🟣 **Administrateur** (fond violet) si `is_admin = true`
  - ⚪ **Membre** (fond gris) si `is_admin = false`

**Actions pour les Admins:**
- Promouvoir un membre → Badge devient violet "Administrateur"
- Rétrograder un admin → Badge devient gris "Membre"
- Retirer un membre du laboratoire

**Restrictions:**
- Un admin ne peut pas se retirer lui-même
- Un admin ne peut pas modifier son propre rôle
- Les membres simples voient les rôles mais ne peuvent pas les modifier

### Exemple Visuel

```
┌─────────────────────────────────────────────┐
│  Membres (3)                                │
├─────────────────────────────────────────────┤
│  👤 Marie Dupont                            │
│     marie@example.com                       │
│     [Administrateur] (violet)               │
│                              Vous           │
├─────────────────────────────────────────────┤
│  👤 Pierre Martin                           │
│     pierre@example.com                      │
│     [Administrateur] (violet)               │
│     [Rétrograder] [Retirer]                 │
├─────────────────────────────────────────────┤
│  👤 Sophie Bernard                          │
│     sophie@example.com                      │
│     [Membre] (gris)                         │
│     [Promouvoir] [Retirer]                  │
└─────────────────────────────────────────────┘
```

## Scénarios d'Utilisation

### Scénario 1: Nouvel Utilisateur Crée un Labo

1. L'utilisateur s'inscrit via `/signup`
2. Choisit "Créer un laboratoire"
3. Remplit le formulaire (nom, description)
4. **Système crée:**
   - ✅ Compte utilisateur
   - ✅ Laboratoire
   - ✅ Code d'invitation (ex: `ECOLAB01`)
   - ✅ Lien user-laboratoire avec `is_admin = true`
5. Redirection vers `/dashboard`
6. L'utilisateur voit son laboratoire vide
7. Badge "Administrateur" visible sur sa page laboratoire

### Scénario 2: Utilisateur Rejoint un Labo

1. L'admin partage le code `ECOLAB01` avec son équipe
2. Nouvel utilisateur s'inscrit via `/signup`
3. Choisit "Rejoindre un laboratoire"
4. Saisit le code `ECOLAB01`
5. **Système crée:**
   - ✅ Compte utilisateur
   - ✅ Lien user-laboratoire avec `is_admin = false`
6. Redirection vers `/dashboard`
7. L'utilisateur voit les appareils du laboratoire
8. Badge "Membre" visible sur la page laboratoire
9. Pas d'accès aux fonctions admin (import/export, gestion membres)

### Scénario 3: Utilisateur se Connecte sans Labo

1. Utilisateur qui a été retiré d'un labo se connecte
2. OU: Utilisateur créé manuellement en base sans labo
3. Lors de l'accès à `/dashboard`:
   - ❌ Redirection automatique vers `/dashboard/join-lab`
4. Page affiche:
   - ⚠️ Alerte: "Vous devez créer ou rejoindre un laboratoire"
   - 🏢 Option: Créer un laboratoire
   - 🔗 Option: Rejoindre avec code
5. L'utilisateur DOIT choisir une option
6. Après création/jointure → accès au dashboard

### Scénario 4: Admin Gère les Rôles

1. Admin accède à `/dashboard/my-lab`
2. Voit la liste des membres avec leurs badges
3. Décide de promouvoir Sophie en admin:
   - Clic sur "Promouvoir"
   - Badge Sophie passe de gris "Membre" à violet "Administrateur"
   - Sophie peut maintenant importer des appareils
4. Décide de rétrograder Pierre:
   - Clic sur "Rétrograder"
   - Badge Pierre passe de violet "Administrateur" à gris "Membre"
   - Pierre ne peut plus gérer les appareils

## Fichiers Modifiés

### Nouveaux Fichiers

1. **`/app/dashboard/join-lab/page.tsx`**
   - Page serveur de redirection pour utilisateurs sans labo

2. **`/components/dashboard/join-lab-page-content.tsx`**
   - Composant client avec formulaires création/jointure
   - Interface moderne avec gradient
   - Gestion des erreurs et succès

3. **`/lib/utils/check-user-lab.ts`**
   - Helper pour vérifier laboratoire utilisateur
   - Utilisable dans toutes les pages

### Fichiers Modifiés

1. **`/app/dashboard/page.tsx`**
   - Ajout vérification laboratoire
   - Redirection si pas de labo

2. **`/app/dashboard/devices/page.tsx`**
   - Ajout vérification laboratoire
   - Redirection si pas de labo

3. **`/app/dashboard/alerts/page.tsx`**
   - Ajout vérification laboratoire
   - Redirection si pas de labo

4. **`/app/dashboard/analytics/page.tsx`**
   - Ajout vérification laboratoire
   - Redirection si pas de labo

5. **`/components/dashboard/my-lab-page-content.tsx`**
   - Déjà configuré avec badges de rôles
   - Affichage "Administrateur" ou "Membre"
   - Actions conditionnelles selon rôle

## Avantages de cette Approche

### Sécurité
- ✅ Impossible d'accéder au dashboard sans laboratoire
- ✅ Vérification côté serveur (pas de contournement client)
- ✅ Redirection automatique pour toutes les pages protégées

### Expérience Utilisateur
- ✅ Message clair sur l'action requise
- ✅ Interface intuitive pour créer/rejoindre
- ✅ Feedback immédiat après création/jointure
- ✅ Rôles visibles et compréhensibles

### Gestion des Équipes
- ✅ Distinction claire admin/membre
- ✅ Badges visuels pour identifier les rôles
- ✅ Gestion facile des permissions
- ✅ Possibilité de promouvoir/rétrograder

### Isolation des Données
- ✅ Chaque laboratoire est isolé
- ✅ Utilisateurs ne voient que leur labo
- ✅ Pas de fuite de données entre labos
- ✅ RLS Supabase en complément

## Test de la Nouvelle Logique

### Test 1: Utilisateur sans Labo
```bash
1. Créer un utilisateur en base (INSERT INTO profiles)
2. Ne PAS créer d'entrée dans user_laboratories
3. Se connecter avec cet utilisateur
4. Vérifier: Redirection vers /dashboard/join-lab
5. Essayer d'accéder à /dashboard directement
6. Vérifier: Toujours redirigé vers /dashboard/join-lab
```

### Test 2: Création de Labo
```bash
1. Sur /dashboard/join-lab, cliquer "Créer un laboratoire"
2. Remplir: Nom = "EcoLab Test", Description = "Test"
3. Soumettre le formulaire
4. Vérifier: Message de succès avec code d'invitation
5. Vérifier: Redirection automatique vers /dashboard
6. Vérifier: Accès autorisé à toutes les pages
```

### Test 3: Jointure avec Code
```bash
1. Noter le code d'invitation du Test 2
2. Créer un nouvel utilisateur
3. Se connecter → Redirigé vers /dashboard/join-lab
4. Cliquer "Rejoindre un laboratoire"
5. Saisir le code d'invitation
6. Vérifier: Message de succès
7. Vérifier: Redirection vers /dashboard
8. Vérifier: Accès aux appareils du labo
```

### Test 4: Affichage des Rôles
```bash
1. Se connecter en tant qu'admin (Test 2)
2. Accéder à /dashboard/my-lab
3. Vérifier: Badge "Administrateur" (violet)
4. Se connecter en tant que membre (Test 3)
5. Accéder à /dashboard/my-lab
6. Vérifier: Badge "Membre" (gris)
```

### Test 5: Gestion des Rôles
```bash
1. Se connecter en tant qu'admin
2. Accéder à /dashboard/my-lab
3. Cliquer "Promouvoir" sur un membre
4. Vérifier: Badge passe à "Administrateur"
5. Cliquer "Rétrograder"
6. Vérifier: Badge repasse à "Membre"
```

## Résumé

La nouvelle logique garantit que:

1. ✅ **Obligation de laboratoire**: Tout utilisateur DOIT faire partie d'un labo
2. ✅ **Redirection automatique**: Pas de labo = redirection vers page de jointure
3. ✅ **Choix clair**: Créer ou rejoindre un laboratoire
4. ✅ **Rôles visibles**: Badges "Administrateur" ou "Membre"
5. ✅ **Gestion flexible**: Admins peuvent modifier les rôles
6. ✅ **Sécurité renforcée**: Vérification sur toutes les pages

Le système est maintenant complètement configuré et sécurisé! 🎉
