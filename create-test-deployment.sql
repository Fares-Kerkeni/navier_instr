-- Script pour créer un déploiement de test
-- Exécutez ce script dans Supabase SQL Editor

-- 1. Trouver l'appareil TEST
SELECT id, serial_number, manufacturer_id FROM devices WHERE serial_number = 'TEST';

-- 2. Trouver une config version disponible
SELECT id, version, model_name, manufacturer_id, file_path
FROM device_config_versions
ORDER BY created_at DESC
LIMIT 5;

-- 3. Créer un nouveau déploiement (remplacez les IDs par les vraies valeurs ci-dessus)
-- INSERT INTO device_config_deployments (
--   device_id,
--   config_version_id,
--   status,
--   mqtt_topic,
--   mqtt_message_id,
--   scheduled_at,
--   deployed_by,
--   metadata
-- ) VALUES (
--   'VOTRE_DEVICE_ID',  -- ID de l'appareil TEST
--   'VOTRE_CONFIG_VERSION_ID',  -- ID de la version de config
--   'pending',
--   'v1/devices/TEST/config',
--   'manual-test-' || NOW(),
--   NOW(),
--   '21da84f8-5e17-46f8-ac9e-7c238beafc55',  -- Votre user ID
--   '{"test": true}'::jsonb
-- )
-- RETURNING *;
