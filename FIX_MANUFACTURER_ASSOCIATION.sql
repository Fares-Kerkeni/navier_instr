-- ===============================================
-- Script de correction : Association fabricant
-- À exécuter dans Supabase SQL Editor
-- ===============================================

-- 1. Voir tous les utilisateurs avec rôle manufacturer
SELECT
  u.id,
  u.email,
  p.role,
  p.full_name
FROM auth.users u
JOIN profiles p ON u.id = p.id
WHERE p.role = 'manufacturer';

-- 2. Voir tous les fabricants existants
SELECT id, name, contact_email FROM manufacturers;

-- 3. Voir les associations existantes
SELECT
  um.user_id,
  u.email,
  um.manufacturer_id,
  m.name as manufacturer_name
FROM user_manufacturers um
JOIN auth.users u ON um.user_id = u.id
JOIN manufacturers m ON um.manufacturer_id = m.id;

-- ===============================================
-- SOLUTION : Créer l'association manquante
-- ===============================================

DO $$
DECLARE
  v_user_id UUID;
  v_manufacturer_id UUID;
BEGIN
  -- Récupérer le premier utilisateur avec rôle manufacturer
  SELECT u.id INTO v_user_id
  FROM auth.users u
  JOIN profiles p ON u.id = p.id
  WHERE p.role = 'manufacturer'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Aucun utilisateur avec rôle manufacturer trouvé';
  END IF;

  RAISE NOTICE '✓ User ID trouvé: %', v_user_id;

  -- Récupérer ou créer un fabricant
  SELECT id INTO v_manufacturer_id
  FROM manufacturers
  LIMIT 1;

  IF v_manufacturer_id IS NULL THEN
    -- Créer un nouveau fabricant
    INSERT INTO manufacturers (
      name,
      description,
      contact_email
    ) VALUES (
      'Legend''AIR',
      'Fabricant d''appareils de prélèvement d''air',
      (SELECT email FROM auth.users WHERE id = v_user_id)
    ) RETURNING id INTO v_manufacturer_id;

    RAISE NOTICE '✓ Nouveau fabricant créé avec ID: %', v_manufacturer_id;
  ELSE
    RAISE NOTICE '✓ Fabricant existant trouvé avec ID: %', v_manufacturer_id;
  END IF;

  -- Vérifier si l'association existe déjà
  IF EXISTS (
    SELECT 1 FROM user_manufacturers
    WHERE user_id = v_user_id AND manufacturer_id = v_manufacturer_id
  ) THEN
    RAISE NOTICE '⚠ Association déjà existante';
  ELSE
    -- Créer l'association
    INSERT INTO user_manufacturers (user_id, manufacturer_id, is_admin)
    VALUES (v_user_id, v_manufacturer_id, true);

    RAISE NOTICE '✓ Association créée entre user % et manufacturer %', v_user_id, v_manufacturer_id;
  END IF;

  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ Configuration terminée avec succès!';
  RAISE NOTICE '========================================';
END $$;

-- 4. VÉRIFICATION FINALE
SELECT
  u.email as "Email Utilisateur",
  p.role as "Rôle",
  m.name as "Fabricant",
  um.is_admin as "Admin"
FROM auth.users u
JOIN profiles p ON u.id = p.id
LEFT JOIN user_manufacturers um ON u.id = um.user_id
LEFT JOIN manufacturers m ON um.manufacturer_id = m.id
WHERE p.role = 'manufacturer';
