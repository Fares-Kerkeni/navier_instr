# 🏢 Système de Groupes et Gestion des Appareils

## Vue d'Ensemble

Le système fonctionne avec **3 niveaux** :

1. **Constructeur** (Manufacturer) - Possède tous les appareils
2. **Laboratoire** (Laboratory) - Groupe d'utilisateurs
3. **Utilisateur** (User) - Membre d'un ou plusieurs laboratoires

## 📋 Flux d'Inscription

### Option 1 : Créer un Laboratoire

```
┌─────────────────────────────────────────────┐
│  1. Utilisateur s'inscrit                   │
│     - Email + Mot de passe                  │
│     - Nom complet                           │
│                                             │
│  2. Choisit "Créer un laboratoire"          │
│     - Nom du labo                           │
│     - Description (optionnel)               │
│                                             │
│  3. Système crée :                          │
│     ✅ Compte utilisateur                    │
│     ✅ Laboratoire                           │
│     ✅ Code d'invitation (8 caractères)      │
│     ✅ Lien user ↔ lab (admin = TRUE)       │
│                                             │
│  4. Résultat :                              │
│     → Utilisateur devient admin du labo     │
│     → Peut inviter d'autres membres         │
│     → Peut importer des appareils           │
└─────────────────────────────────────────────┘
```

### Option 2 : Rejoindre un Laboratoire

```
┌─────────────────────────────────────────────┐
│  1. Utilisateur s'inscrit                   │
│     - Email + Mot de passe                  │
│     - Nom complet                           │
│                                             │
│  2. Choisit "Rejoindre un laboratoire"      │
│     - Saisit le code d'invitation           │
│       (fourni par l'admin du labo)          │
│                                             │
│  3. Système vérifie :                       │
│     ✅ Code existe                           │
│     ✅ Code actif                            │
│     ✅ Code non expiré                       │
│     ✅ Nombre max d'utilisations OK          │
│                                             │
│  4. Système crée :                          │
│     ✅ Compte utilisateur                    │
│     ✅ Lien user ↔ lab (admin = FALSE)      │
│                                             │
│  5. Résultat :                              │
│     → Utilisateur devient membre du labo    │
│     → Accède aux appareils partagés         │
│     → Peut voir les données                 │
└─────────────────────────────────────────────┘
```

## 🔑 Codes d'Invitation

### Caractéristiques

- **Format** : 8 caractères alphanumériques (ex: `ABCD1234`)
- **Génération** : Automatique lors de la création du labo
- **Unicité** : Chaque code est unique
- **Partage** : L'admin peut partager le code avec son équipe

### Gestion des Codes

```sql
CREATE TABLE laboratory_invites (
    id UUID PRIMARY KEY,
    laboratory_id UUID,          -- Labo concerné
    code TEXT UNIQUE,            -- Code (ex: ABCD1234)
    created_by UUID,             -- Qui a créé le code
    is_active BOOLEAN,           -- Actif ou non
    uses INTEGER,                -- Nombre d'utilisations
    max_uses INTEGER,            -- Maximum d'utilisations (NULL = illimité)
    expires_at TIMESTAMPTZ,      -- Date d'expiration
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);
```

### Créer un Nouveau Code

Un admin peut créer plusieurs codes (ex: un par équipe, temporaire, etc.)

```typescript
const newCode = await supabase
  .from('laboratory_invites')
  .insert({
    laboratory_id: labId,
    code: generateCode(),
    created_by: userId,
    is_active: true,
    max_uses: 10,  // Limite à 10 personnes
    expires_at: '2024-12-31'  // Expire fin d'année
  })
```

## 🏗️ Gestion des Appareils

### Principe

```
Constructeur (fabricant)
    └── Possède TOUS les appareils (devices.manufacturer_id)
         ↓
    Laboratoires
         └── "Importent" des appareils dans leur parc
              (devices.laboratory_id = lab_id)
```

### Workflow d'Import

```
1. Admin du labo va dans "Gestion des Appareils"

2. Voit la liste des appareils disponibles
   (du constructeur, non encore assignés)

3. Sélectionne les appareils à importer

4. Clic sur "Importer dans mon parc"

5. Système met à jour:
   UPDATE devices
   SET laboratory_id = 'mon_lab_id'
   WHERE id IN (selected_devices)
   AND manufacturer_id = 'constructeur_id'
   AND laboratory_id IS NULL  -- Seulement si non assignés

6. Résultat:
   ✅ Appareil visible dans le parc du labo
   ✅ Tous les membres du labo y ont accès
   ✅ Le constructeur garde la propriété (manufacturer_id)
```

### Export (Retour)

```
Un admin peut aussi "retourner" un appareil au constructeur:

UPDATE devices
SET laboratory_id = NULL
WHERE id = 'device_id'
AND laboratory_id = 'mon_lab_id'

→ L'appareil redevient disponible pour d'autres labos
```

## 👥 Rôles dans les Groupes

### Table user_laboratories

```sql
CREATE TABLE user_laboratories (
    user_id UUID,
    laboratory_id UUID,
    is_admin BOOLEAN DEFAULT FALSE,  -- Admin ou membre simple
    created_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, laboratory_id)
);
```

### Permissions

#### Admin (is_admin = TRUE)
- ✅ Gérer les membres (inviter, retirer)
- ✅ Gérer les codes d'invitation
- ✅ Importer/Exporter des appareils
- ✅ Modifier les infos du labo
- ✅ Voir toutes les données
- ✅ Configurer les appareils

#### Membre (is_admin = FALSE)
- ✅ Voir les appareils du labo
- ✅ Voir les données et graphiques
- ✅ Créer des rapports
- ❌ Gérer les membres
- ❌ Importer/Exporter des appareils
- ❌ Modifier le labo

### Promouvoir un Membre en Admin

```typescript
await supabase
  .from('user_laboratories')
  .update({ is_admin: true })
  .eq('user_id', memberId)
  .eq('laboratory_id', labId)
```

## 📊 Exemple Complet

### Scénario

**Laboratoire "EcoLab Paris"**

1. **Marie** crée le labo
   - Devient admin automatiquement
   - Reçoit le code: `ECOLAB01`

2. **Marie** partage le code avec son équipe
   - Envoie `ECOLAB01` par email

3. **Pierre** et **Sophie** s'inscrivent
   - Utilisent le code `ECOLAB01`
   - Deviennent membres du labo

4. **Marie** (admin) va dans "Gestion des Appareils"
   - Voit 50 appareils du constructeur "AirTech"
   - Sélectionne 5 appareils
   - Clic "Importer dans mon parc"

5. **Résultat**
   - Marie, Pierre et Sophie voient les 5 appareils
   - Peuvent consulter les données
   - Peuvent créer des rapports

6. **Marie** promeut **Pierre** en admin
   - Pierre peut maintenant gérer le labo aussi

## 🔐 Sécurité (RLS)

### Politiques Supabase

```sql
-- Un utilisateur ne voit que les labos dont il est membre
CREATE POLICY "Users see their labs" ON laboratories
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratories.id
            AND user_laboratories.user_id = auth.uid()
        )
    );

-- Un utilisateur ne voit que les appareils de ses labos
CREATE POLICY "Users see lab devices" ON devices
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = devices.laboratory_id
            AND user_laboratories.user_id = auth.uid()
        )
    );

-- Seuls les admins peuvent modifier le labo
CREATE POLICY "Lab admins can update" ON laboratories
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratories.id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );
```

## 🎯 Pages à Créer

### 1. Page d'Inscription ✅
- `/signup`
- Choix : Créer ou Rejoindre
- Formulaire adapté

### 2. Page Mon Laboratoire
- `/dashboard/my-lab`
- Infos du labo
- Liste des membres
- Codes d'invitation
- Promouvoir/Rétrograder membres

### 3. Page Gestion des Appareils
- `/dashboard/devices/manage`
- Liste des appareils disponibles (constructeur)
- Liste des appareils importés
- Boutons Import/Export

### 4. Page Codes d'Invitation
- `/dashboard/my-lab/invites`
- Liste des codes
- Créer nouveau code
- Désactiver un code
- Voir les utilisations

## 📝 Prochaines Étapes

1. ✅ **Créer la migration SQL** pour `laboratory_invites`
2. ✅ **Page d'inscription** avec les 2 options
3. 🔄 **Page Mon Laboratoire** (en cours)
4. ⏳ **Page Gestion Appareils**
5. ⏳ **Intégrer le système au dashboard**

## 🎨 Améliorations Futures

- [ ] Plusieurs labos par utilisateur
- [ ] Transfert de propriété d'un labo
- [ ] Logs d'audit (qui a fait quoi)
- [ ] Notifications (nouveau membre, nouvel appareil)
- [ ] Statistiques d'utilisation des codes
- [ ] QR Code pour les invitations
- [ ] Demandes d'accès (au lieu de code)

---

**Le système est maintenant prêt ! 🚀**

Pour tester :
1. Exécuter les migrations SQL dans Supabase
2. Aller sur `/signup`
3. Créer un laboratoire
4. Noter le code d'invitation
5. S'inscrire avec un autre compte en rejoignant le labo
