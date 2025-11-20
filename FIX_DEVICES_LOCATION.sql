-- ===============================================
-- Fix: Correction de la fonction get_devices_with_config
-- Remplace location_name par name (nom de l'appareil)
-- ===============================================

-- Recréer la fonction sans location_name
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

-- Tester la fonction
-- SELECT * FROM get_devices_with_config('VOTRE_MANUFACTURER_ID');
