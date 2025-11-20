-- ===============================================
-- Diagnostic et Fix: Accès refusé au fabricant
-- ===============================================

-- 1. Vérifier votre profil utilisateur
SELECT
  p.id as user_id,
  p.email,
  p.role,
  p.full_name
FROM profiles p
WHERE p.email = 'VOTRE_EMAIL';  -- Remplacez par votre email de connexion

-- 2. Vérifier les fabricants existants
SELECT
  m.id as manufacturer_id,
  m.name,
  m.created_at
FROM manufacturers m
ORDER BY m.created_at DESC;

-- 3. Vérifier l'association user_manufacturers (IMPORTANT!)
SELECT
  um.id,
  um.user_id,
  um.manufacturer_id,
  p.email as user_email,
  m.name as manufacturer_name,
  um.role as user_manufacturer_role,
  um.created_at
FROM user_manufacturers um
JOIN profiles p ON p.id = um.user_id
JOIN manufacturers m ON m.id = um.manufacturer_id
WHERE p.email = 'VOTRE_EMAIL';  -- Remplacez par votre email

-- Si la ligne 3 ne retourne RIEN, c'est le problème!
-- Exécutez cette requête pour créer l'association:

/*
-- 4. SOLUTION: Créer l'association user → manufacturer
INSERT INTO user_manufacturers (user_id, manufacturer_id, role)
SELECT
  p.id,
  m.id,
  'admin'  -- ou 'manager', 'viewer'
FROM profiles p
CROSS JOIN manufacturers m
WHERE p.email = 'VOTRE_EMAIL'  -- Votre email
  AND m.name = 'NOM_DE_VOTRE_FABRICANT'  -- Le nom de votre fabricant
ON CONFLICT (user_id, manufacturer_id) DO NOTHING;
*/

-- 5. Vérifier les appareils du fabricant
SELECT
  d.id,
  d.serial_number,
  d.model,
  d.name,
  d.manufacturer_id,
  m.name as manufacturer_name
FROM devices d
JOIN manufacturers m ON m.id = d.manufacturer_id
ORDER BY d.created_at DESC
LIMIT 10;

-- 6. Vérifier les configurations existantes
SELECT
  dcv.id,
  dcv.model_name,
  dcv.version,
  dcv.version_name,
  dcv.manufacturer_id,
  m.name as manufacturer_name,
  dcv.is_stable,
  dcv.created_at
FROM device_config_versions dcv
JOIN manufacturers m ON m.id = dcv.manufacturer_id
ORDER BY dcv.created_at DESC
LIMIT 10;

-- ===============================================
-- Créer l'association si elle n'existe pas
-- ===============================================

-- Étape A: Trouver votre user_id
DO $$
DECLARE
  v_user_id UUID;
  v_manufacturer_id UUID;
BEGIN
  -- Récupérer l'ID utilisateur (CHANGEZ L'EMAIL!)
  SELECT id INTO v_user_id
  FROM profiles
  WHERE email = 'VOTRE_EMAIL';  -- ← CHANGEZ ICI

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Utilisateur non trouvé avec cet email';
  END IF;

  RAISE NOTICE 'User ID trouvé: %', v_user_id;

  -- Récupérer l'ID du fabricant (CHANGEZ LE NOM!)
  SELECT id INTO v_manufacturer_id
  FROM manufacturers
  WHERE name = 'NOM_DE_VOTRE_FABRICANT'  -- ← CHANGEZ ICI
  LIMIT 1;

  IF v_manufacturer_id IS NULL THEN
    RAISE EXCEPTION 'Fabricant non trouvé avec ce nom';
  END IF;

  RAISE NOTICE 'Manufacturer ID trouvé: %', v_manufacturer_id;

  -- Créer ou mettre à jour l'association
  INSERT INTO user_manufacturers (user_id, manufacturer_id, role)
  VALUES (v_user_id, v_manufacturer_id, 'admin')
  ON CONFLICT (user_id, manufacturer_id)
  DO UPDATE SET
    role = 'admin',
    updated_at = NOW();

  RAISE NOTICE 'Association créée avec succès!';

END $$;

-- ===============================================
-- Vérification finale
-- ===============================================

SELECT
  '✅ Votre association user_manufacturers:' as status,
  um.id,
  p.email,
  m.name as fabricant,
  um.role,
  um.created_at
FROM user_manufacturers um
JOIN profiles p ON p.id = um.user_id
JOIN manufacturers m ON m.id = um.manufacturer_id
WHERE p.email = 'VOTRE_EMAIL';  -- Remplacez par votre email

-- Si vous voyez une ligne, c'est bon! ✅
-- Sinon, vérifiez que vous avez bien changé les valeurs ci-dessus
