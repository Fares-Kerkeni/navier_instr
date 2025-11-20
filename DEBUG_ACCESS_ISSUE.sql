-- ===============================================
-- DEBUG: Accès refusé au fabricant
-- ===============================================

-- 1. Vérifier votre profil
SELECT
  id,
  email,
  role,
  full_name,
  created_at
FROM profiles
WHERE id = '21da84f8-5e17-46f8-ac9e-7c238beafc55';

-- 2. Vérifier tous les fabricants
SELECT
  id,
  name,
  created_at
FROM manufacturers
ORDER BY created_at DESC;

-- 3. Vérifier les associations user_manufacturers pour VOUS
SELECT
  um.user_id,
  um.manufacturer_id,
  um.is_admin,
  p.email,
  m.name as manufacturer_name,
  um.created_at
FROM user_manufacturers um
JOIN profiles p ON p.id = um.user_id
JOIN manufacturers m ON m.id = um.manufacturer_id
WHERE um.user_id = '21da84f8-5e17-46f8-ac9e-7c238beafc55';

-- 4. Vérifier TOUTES les associations user_manufacturers (pour voir si quelqu'un d'autre en a)
SELECT
  um.user_id,
  um.manufacturer_id,
  um.is_admin,
  p.email,
  m.name as manufacturer_name
FROM user_manufacturers um
JOIN profiles p ON p.id = um.user_id
JOIN manufacturers m ON m.id = um.manufacturer_id
ORDER BY um.created_at DESC;

-- 5. Vérifier les RLS policies sur user_manufacturers
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'user_manufacturers';

-- ===============================================
-- Si la requête 3 retourne 0 lignes, exécutez ceci:
-- ===============================================

-- Supprimer toute association existante (au cas où)
DELETE FROM user_manufacturers
WHERE user_id = '21da84f8-5e17-46f8-ac9e-7c238beafc55';

-- Créer l'association avec le PREMIER fabricant
INSERT INTO user_manufacturers (user_id, manufacturer_id, is_admin)
SELECT
  '21da84f8-5e17-46f8-ac9e-7c238beafc55',
  id,
  true
FROM manufacturers
ORDER BY created_at DESC
LIMIT 1;

-- Vérifier à nouveau
SELECT
  um.*,
  p.email,
  m.name as manufacturer_name
FROM user_manufacturers um
JOIN profiles p ON p.id = um.user_id
JOIN manufacturers m ON m.id = um.manufacturer_id
WHERE um.user_id = '21da84f8-5e17-46f8-ac9e-7c238beafc55';
