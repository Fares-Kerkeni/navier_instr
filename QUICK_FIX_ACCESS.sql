-- ===============================================
-- FIX RAPIDE: Accès refusé au fabricant
-- ===============================================

-- ÉTAPE 1: Trouvez vos IDs
-- Copiez les résultats de ces requêtes:

-- Votre USER ID:
SELECT id, email, role FROM profiles WHERE email = 'VOTRE_EMAIL';
-- Résultat: Copiez l'ID

-- Votre MANUFACTURER ID:
SELECT id, name FROM manufacturers ORDER BY created_at DESC LIMIT 5;
-- Résultat: Copiez l'ID du fabricant que vous voulez

-- ===============================================
-- ÉTAPE 2: Créer l'association
-- Remplacez les UUID ci-dessous par les IDs trouvés:
-- ===============================================

INSERT INTO user_manufacturers (user_id, manufacturer_id, role)
VALUES (
  'VOTRE_USER_ID_ICI',           -- ← USER ID de l'étape 1
  'VOTRE_MANUFACTURER_ID_ICI',   -- ← MANUFACTURER ID de l'étape 1
  'admin'
)
ON CONFLICT (user_id, manufacturer_id) DO UPDATE
SET role = 'admin', updated_at = NOW();

-- ===============================================
-- ÉTAPE 3: Vérification
-- ===============================================

SELECT
  um.*,
  p.email,
  m.name as manufacturer_name
FROM user_manufacturers um
JOIN profiles p ON p.id = um.user_id
JOIN manufacturers m ON m.id = um.manufacturer_id
WHERE p.email = 'VOTRE_EMAIL';

-- Si vous voyez une ligne, c'est réglé! ✅
