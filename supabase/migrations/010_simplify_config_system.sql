-- ===============================================
-- Migration: Simplification du système de configuration
-- Utilise devices.model au lieu de device_models
-- ===============================================

BEGIN;

-- 1. Sauvegarder les données existantes si nécessaire
-- (si des configurations existent déjà)

-- 2. Supprimer les vues qui dépendent des colonnes à modifier
DROP VIEW IF EXISTS device_config_summary CASCADE;

-- 3. Supprimer les contraintes de clé étrangère
ALTER TABLE IF EXISTS devices
  DROP CONSTRAINT IF EXISTS devices_model_id_fkey,
  DROP CONSTRAINT IF EXISTS devices_current_config_version_id_fkey;

ALTER TABLE IF EXISTS device_config_versions
  DROP CONSTRAINT IF EXISTS device_config_versions_model_id_fkey;

-- 4. Modifier device_config_versions pour utiliser model_name
ALTER TABLE device_config_versions
  DROP COLUMN IF EXISTS model_id CASCADE;

ALTER TABLE device_config_versions
  ADD COLUMN IF NOT EXISTS model_name VARCHAR(255) NOT NULL DEFAULT 'UNKNOWN';

-- Créer un index pour les recherches par model_name
CREATE INDEX IF NOT EXISTS idx_device_config_versions_model_name
  ON device_config_versions(model_name);

-- 5. Modifier devices - supprimer model_id, garder model (texte) et current_config_version_id
ALTER TABLE devices
  DROP COLUMN IF EXISTS model_id CASCADE;

-- S'assurer que la colonne model existe et n'est pas nullable
-- (on skip cette étape si model est NULL pour certains devices)
-- ALTER TABLE devices
--   ALTER COLUMN model SET NOT NULL;

-- 6. Supprimer complètement la table device_models
DROP TABLE IF EXISTS device_models CASCADE;

-- 7. Mettre à jour les RLS policies pour device_config_versions
DROP POLICY IF EXISTS "device_config_versions_manufacturer_read" ON device_config_versions;
DROP POLICY IF EXISTS "device_config_versions_manufacturer_insert" ON device_config_versions;
DROP POLICY IF EXISTS "device_config_versions_manufacturer_update" ON device_config_versions;

-- Lecture: manufacturer peut voir ses propres configs
CREATE POLICY "device_config_versions_manufacturer_read"
  ON device_config_versions
  FOR SELECT
  USING (
    manufacturer_id IN (
      SELECT manufacturer_id
      FROM user_manufacturers
      WHERE user_id = auth.uid()
    )
  );

-- Insertion: manufacturer peut créer des configs
CREATE POLICY "device_config_versions_manufacturer_insert"
  ON device_config_versions
  FOR INSERT
  WITH CHECK (
    manufacturer_id IN (
      SELECT manufacturer_id
      FROM user_manufacturers
      WHERE user_id = auth.uid()
    )
  );

-- Mise à jour: manufacturer peut modifier ses configs
CREATE POLICY "device_config_versions_manufacturer_update"
  ON device_config_versions
  FOR UPDATE
  USING (
    manufacturer_id IN (
      SELECT manufacturer_id
      FROM user_manufacturers
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    manufacturer_id IN (
      SELECT manufacturer_id
      FROM user_manufacturers
      WHERE user_id = auth.uid()
    )
  );

-- 8. Créer une vue utile pour lister les modèles avec nombre d'appareils
CREATE OR REPLACE VIEW device_models_summary AS
SELECT
  d.model AS model_name,
  m.id AS manufacturer_id,
  m.name AS manufacturer_name,
  COUNT(DISTINCT d.id) AS device_count,
  COUNT(DISTINCT dcv.id) AS config_versions_count,
  MAX(dcv.created_at) AS last_config_upload
FROM devices d
JOIN manufacturers m ON d.manufacturer_id = m.id
LEFT JOIN device_config_versions dcv ON dcv.model_name = d.model AND dcv.manufacturer_id = m.id
WHERE d.model IS NOT NULL
GROUP BY d.model, m.id, m.name;

-- Accès en lecture pour les manufacturers
GRANT SELECT ON device_models_summary TO authenticated;

-- 9. Créer une fonction pour obtenir les modèles d'un fabricant
CREATE OR REPLACE FUNCTION get_manufacturer_models(p_manufacturer_id UUID)
RETURNS TABLE (
  model_name VARCHAR,
  device_count BIGINT,
  config_versions_count BIGINT,
  last_config_upload TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.model::VARCHAR AS model_name,
    COUNT(DISTINCT d.id) AS device_count,
    COUNT(DISTINCT dcv.id) AS config_versions_count,
    MAX(dcv.created_at) AS last_config_upload
  FROM devices d
  LEFT JOIN device_config_versions dcv
    ON dcv.model_name = d.model
    AND dcv.manufacturer_id = p_manufacturer_id
  WHERE d.manufacturer_id = p_manufacturer_id
    AND d.model IS NOT NULL
  GROUP BY d.model
  ORDER BY d.model;
END;
$$;

-- 10. Créer une fonction pour obtenir les appareils avec leur config actuelle
CREATE OR REPLACE FUNCTION get_devices_with_config(p_manufacturer_id UUID)
RETURNS TABLE (
  device_id UUID,
  serial_number VARCHAR,
  model_name VARCHAR,
  location_name VARCHAR,
  current_config_version_id UUID,
  config_version VARCHAR,
  config_version_name VARCHAR,
  is_stable BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id AS device_id,
    d.serial_number::VARCHAR AS serial_number,
    d.model::VARCHAR AS model_name,
    COALESCE(d.name, d.serial_number)::VARCHAR AS location_name, -- Utilise 'name' au lieu de 'location_name'
    d.current_config_version_id,
    dcv.version::VARCHAR AS config_version,
    dcv.version_name::VARCHAR AS config_version_name,
    dcv.is_stable
  FROM devices d
  LEFT JOIN device_config_versions dcv ON d.current_config_version_id = dcv.id
  WHERE d.manufacturer_id = p_manufacturer_id
  ORDER BY d.model, d.serial_number;
END;
$$;

COMMIT;

-- ===============================================
-- Notes de migration
-- ===============================================
-- Ce script:
-- 1. Supprime la table device_models (non nécessaire)
-- 2. Modifie device_config_versions pour utiliser model_name (string)
-- 3. Garde devices.model comme référence principale
-- 4. Crée des vues et fonctions helpers pour les requêtes courantes
-- 5. Met à jour les RLS policies
-- ===============================================
