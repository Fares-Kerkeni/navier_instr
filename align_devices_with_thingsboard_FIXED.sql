-- Alignement de la table devices avec ThingsBoard (VERSION CORRIGÉE)
-- Basé sur la structure de la table 'device' dans ThingsBoard
-- Compatible avec le schéma existant

-- 1. Ajouter les colonnes manquantes à la table devices
ALTER TABLE devices ADD COLUMN IF NOT EXISTS device_data JSONB DEFAULT '{}'::jsonb;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS additional_info JSONB DEFAULT '{}'::jsonb;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS label VARCHAR(255);
ALTER TABLE devices ADD COLUMN IF NOT EXISTS type VARCHAR(255);
ALTER TABLE devices ADD COLUMN IF NOT EXISTS external_id UUID;

-- 2. Créer une table pour les profils d'appareils (device_profile)
CREATE TABLE IF NOT EXISTS device_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(255) NOT NULL DEFAULT 'DEFAULT',
    description TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    transport_type VARCHAR(255) DEFAULT 'MQTT', -- MQTT, HTTP, CoAP, LWM2M
    profile_data JSONB DEFAULT '{}'::jsonb,
    provision_type VARCHAR(255) DEFAULT 'DISABLED', -- DISABLED, ALLOW_CREATE_NEW_DEVICES, CHECK_PRE_PROVISIONED_DEVICES
    provision_device_key VARCHAR(255),
    default_queue_name VARCHAR(255) DEFAULT 'Main',
    firmware_id UUID,
    software_id UUID,
    image TEXT, -- Base64 ou URL de l'image
    version BIGINT DEFAULT 1,

    CONSTRAINT device_profiles_name_unique UNIQUE (name)
);

-- 3. Ajouter la référence au profil dans devices
ALTER TABLE devices ADD COLUMN IF NOT EXISTS device_profile_id UUID REFERENCES device_profiles(id);

-- 4. Créer une table pour les credentials d'appareils (similaire à device_credentials)
CREATE TABLE IF NOT EXISTS device_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    credentials_type VARCHAR(255) NOT NULL DEFAULT 'ACCESS_TOKEN', -- ACCESS_TOKEN, X509_CERTIFICATE, MQTT_BASIC
    credentials_id VARCHAR(255), -- Token ou username
    credentials_value TEXT, -- Secret ou certificate
    version BIGINT DEFAULT 1,

    CONSTRAINT device_credentials_device_unique UNIQUE (device_id),
    CONSTRAINT device_credentials_id_unique UNIQUE (credentials_id)
);

-- 5. Créer une table pour les OTA updates (firmware/software)
CREATE TABLE IF NOT EXISTS ota_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    device_profile_id UUID REFERENCES device_profiles(id),
    type VARCHAR(32) NOT NULL, -- FIRMWARE, SOFTWARE
    title VARCHAR(255) NOT NULL,
    version VARCHAR(255) NOT NULL,
    tag VARCHAR(255),
    url VARCHAR(255),
    file_name VARCHAR(255),
    content_type VARCHAR(255),
    checksum_algorithm VARCHAR(32), -- MD5, SHA256, SHA384, SHA512, CRC32
    checksum VARCHAR(1020),
    data_size BIGINT,
    additional_info JSONB DEFAULT '{}'::jsonb,

    CONSTRAINT ota_packages_unique UNIQUE (device_profile_id, type, version)
);

-- 6. Créer une table pour tracker les déploiements OTA
CREATE TABLE IF NOT EXISTS device_ota_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    ota_package_id UUID NOT NULL REFERENCES ota_packages(id),
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, DOWNLOADING, DOWNLOADED, VERIFIED, UPDATING, UPDATED, FAILED
    progress INTEGER DEFAULT 0, -- 0-100
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_device_ota_updates_device ON device_ota_updates(device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_device_ota_updates_status ON device_ota_updates(status);

-- 7. Créer une vue pour les informations complètes des appareils (CORRIGÉE)
CREATE OR REPLACE VIEW device_info_view AS
SELECT
    d.id,
    d.created_at,
    d.name,
    d.serial_number,
    d.model,
    d.manufacturer_id,
    d.laboratory_id,
    d.status,
    d.firmware_version,
    d.last_seen,
    d.mqtt_client_id,
    d.hardware_version,
    d.installation_date,
    d.calibration_date,
    d.next_calibration_date,
    d.device_data,
    d.additional_info,
    d.label,
    d.type,
    d.device_profile_id,
    d.external_id,

    -- Infos du laboratoire
    l.name as laboratory_name,
    l.contact_email as laboratory_email,

    -- Infos du fabricant
    m.name as manufacturer_name,

    -- Infos du profil
    dp.name as device_profile_name,
    dp.type as device_profile_type,
    dp.transport_type,

    -- Dernière télémétrie
    (
        SELECT jsonb_build_object(
            'temperature', dt.temperature,
            'humidity', dt.humidity,
            'pressure', dt.pressure,
            'battery_level', dt.battery_level,
            'flow_rate', dt.flow_rate,
            'latitude', dt.latitude,
            'longitude', dt.longitude,
            'ts', dt.ts,
            'received_at', dt.received_at
        )
        FROM device_telemetry dt
        WHERE dt.device_id = d.id
        ORDER BY dt.ts DESC
        LIMIT 1
    ) as latest_telemetry,

    -- Compte d'alertes non acquittées
    (
        SELECT COUNT(*)
        FROM device_alerts da
        WHERE da.device_id = d.id
        AND da.is_acknowledged = FALSE
        AND da.is_resolved = FALSE
    ) as unacknowledged_alerts_count,

    -- Statut de connectivité (basé sur last_seen)
    CASE
        WHEN d.last_seen IS NULL THEN 'never_connected'
        WHEN d.last_seen > NOW() - INTERVAL '5 minutes' THEN 'online'
        WHEN d.last_seen > NOW() - INTERVAL '1 hour' THEN 'recently_online'
        ELSE 'offline'
    END as connectivity_status

FROM devices d
LEFT JOIN laboratories l ON l.id = d.laboratory_id
LEFT JOIN manufacturers m ON m.id = d.manufacturer_id
LEFT JOIN device_profiles dp ON dp.id = d.device_profile_id;

-- 8. Créer un profil par défaut
INSERT INTO device_profiles (name, type, description, is_default, transport_type, profile_data)
VALUES (
    'Appareil d''Échantillonnage par Défaut',
    'SAMPLING_DEVICE',
    'Profil par défaut pour les appareils d''échantillonnage d''air conforme NF X 43-050',
    TRUE,
    'MQTT',
    '{
        "configuration": {
            "type": "DEFAULT",
            "transportConfiguration": {
                "type": "MQTT",
                "deviceAttributesTopic": "v1/devices/me/attributes",
                "deviceTelemetryTopic": "v1/devices/me/telemetry"
            }
        },
        "provisioning": {
            "type": "DISABLED"
        },
        "alarms": [
            {
                "alarmType": "High Temperature",
                "createRules": {
                    "CRITICAL": {
                        "condition": {
                            "condition": [
                                {
                                    "key": {"type": "TIME_SERIES", "key": "temperature"},
                                    "valueType": "NUMERIC",
                                    "predicate": {"operation": "GREATER", "value": {"defaultValue": 35}}
                                }
                            ]
                        }
                    }
                }
            }
        ]
    }'::jsonb
)
ON CONFLICT (name) DO NOTHING;

-- 9. Fonction pour générer un token d'accès unique
CREATE OR REPLACE FUNCTION generate_device_access_token()
RETURNS TEXT AS $$
DECLARE
    v_token TEXT;
    v_exists BOOLEAN;
BEGIN
    LOOP
        -- Générer un token aléatoire de 20 caractères
        v_token := encode(gen_random_bytes(15), 'base64');
        v_token := replace(replace(replace(v_token, '+', ''), '/', ''), '=', '');
        v_token := substring(v_token, 1, 20);

        -- Vérifier si le token existe déjà
        SELECT EXISTS(
            SELECT 1 FROM device_credentials WHERE credentials_id = v_token
        ) INTO v_exists;

        -- Si le token n'existe pas, le retourner
        EXIT WHEN NOT v_exists;
    END LOOP;

    RETURN v_token;
END;
$$ LANGUAGE plpgsql;

-- 10. Fonction pour provisionner un appareil avec credentials
CREATE OR REPLACE FUNCTION provision_device(
    p_serial_number VARCHAR,
    p_device_name VARCHAR,
    p_manufacturer_id UUID,
    p_device_profile_id UUID DEFAULT NULL,
    p_credentials_type VARCHAR DEFAULT 'ACCESS_TOKEN'
) RETURNS JSONB AS $$
DECLARE
    v_device_id UUID;
    v_token TEXT;
    v_profile_id UUID;
    v_result JSONB;
BEGIN
    -- Vérifier si l'appareil existe déjà
    SELECT id INTO v_device_id
    FROM devices
    WHERE serial_number = p_serial_number;

    IF v_device_id IS NOT NULL THEN
        RAISE EXCEPTION 'Device with serial number % already exists', p_serial_number;
    END IF;

    -- Obtenir le profil par défaut si non spécifié
    IF p_device_profile_id IS NULL THEN
        SELECT id INTO v_profile_id
        FROM device_profiles
        WHERE is_default = TRUE
        LIMIT 1;
    ELSE
        v_profile_id := p_device_profile_id;
    END IF;

    -- Créer l'appareil
    INSERT INTO devices (
        serial_number,
        name,
        manufacturer_id,
        status,
        device_profile_id,
        created_at
    ) VALUES (
        p_serial_number,
        p_device_name,
        p_manufacturer_id,
        'offline',
        v_profile_id,
        NOW()
    )
    RETURNING id INTO v_device_id;

    -- Générer le token d'accès
    v_token := generate_device_access_token();

    -- Créer les credentials
    INSERT INTO device_credentials (
        device_id,
        credentials_type,
        credentials_id,
        credentials_value
    ) VALUES (
        v_device_id,
        p_credentials_type,
        v_token,
        v_token
    );

    -- Retourner les informations
    v_result := jsonb_build_object(
        'success', TRUE,
        'device_id', v_device_id,
        'serial_number', p_serial_number,
        'access_token', v_token,
        'credentials_type', p_credentials_type,
        'mqtt_topic_telemetry', 'v1/devices/me/telemetry',
        'mqtt_topic_attributes', 'v1/devices/me/attributes',
        'mqtt_username', v_token
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- 11. Fonction pour authentifier un appareil via son token
CREATE OR REPLACE FUNCTION authenticate_device(p_token TEXT)
RETURNS JSONB AS $$
DECLARE
    v_device_id UUID;
    v_device_info JSONB;
BEGIN
    -- Chercher l'appareil avec ce token
    SELECT dc.device_id INTO v_device_id
    FROM device_credentials dc
    WHERE dc.credentials_id = p_token
    AND dc.credentials_type = 'ACCESS_TOKEN';

    IF v_device_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', FALSE,
            'error', 'Invalid credentials'
        );
    END IF;

    -- Mettre à jour last_seen
    UPDATE devices
    SET last_seen = NOW(),
        status = 'active'
    WHERE id = v_device_id;

    -- Récupérer les infos de l'appareil
    SELECT jsonb_build_object(
        'success', TRUE,
        'device_id', d.id,
        'device_name', d.name,
        'serial_number', d.serial_number,
        'device_profile_id', d.device_profile_id,
        'laboratory_id', d.laboratory_id
    ) INTO v_device_info
    FROM devices d
    WHERE d.id = v_device_id;

    RETURN v_device_info;
END;
$$ LANGUAGE plpgsql;

-- 12. Activer RLS sur les nouvelles tables
ALTER TABLE device_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE ota_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_ota_updates ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour device_profiles (visible par tous les utilisateurs authentifiés)
CREATE POLICY device_profiles_read_all ON device_profiles
    FOR SELECT
    USING (auth.uid() IS NOT NULL);

-- Politiques RLS pour device_credentials (seulement les admins du labo)
CREATE POLICY device_credentials_lab_admins ON device_credentials
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_credentials.device_id
            AND ul.user_id = auth.uid()
            AND ul.is_admin = TRUE
        )
    );

-- Politiques RLS pour ota_packages
CREATE POLICY ota_packages_read_all ON ota_packages
    FOR SELECT
    USING (auth.uid() IS NOT NULL);

-- Politiques RLS pour device_ota_updates
CREATE POLICY device_ota_updates_lab_users ON device_ota_updates
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_ota_updates.device_id
            AND ul.user_id = auth.uid()
        )
    );

-- 13. Créer des indexes pour les performances
CREATE INDEX IF NOT EXISTS idx_devices_profile ON devices(device_profile_id);
CREATE INDEX IF NOT EXISTS idx_devices_external_id ON devices(external_id);
CREATE INDEX IF NOT EXISTS idx_devices_type ON devices(type);
CREATE INDEX IF NOT EXISTS idx_devices_last_seen ON devices(last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_device_credentials_type ON device_credentials(credentials_type);
CREATE INDEX IF NOT EXISTS idx_device_profiles_default ON device_profiles(is_default) WHERE is_default = TRUE;

-- 14. Ajouter des contraintes de validation (si elles n'existent pas déjà)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'device_credentials_type_check'
    ) THEN
        ALTER TABLE device_credentials ADD CONSTRAINT device_credentials_type_check
            CHECK (credentials_type IN ('ACCESS_TOKEN', 'X509_CERTIFICATE', 'MQTT_BASIC'));
    END IF;
END $$;

-- 15. Créer une fonction pour mettre à jour le statut de connectivité automatiquement
CREATE OR REPLACE FUNCTION update_device_connectivity_status()
RETURNS void AS $$
BEGIN
    -- Marquer comme offline les appareils inactifs depuis plus de 5 minutes
    UPDATE devices
    SET status = 'offline'
    WHERE status = 'active'
    AND last_seen < NOW() - INTERVAL '5 minutes';

    -- Marquer comme active les appareils récemment vus
    UPDATE devices
    SET status = 'active'
    WHERE status = 'offline'
    AND last_seen > NOW() - INTERVAL '5 minutes';
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE device_profiles IS 'Profils d''appareils définissant les configurations par défaut et les types de transport';
COMMENT ON TABLE device_credentials IS 'Credentials d''authentification pour les appareils (tokens, certificats, etc.)';
COMMENT ON TABLE ota_packages IS 'Packages de mise à jour firmware/software OTA (Over-The-Air)';
COMMENT ON TABLE device_ota_updates IS 'Historique des mises à jour OTA déployées sur les appareils';
COMMENT ON VIEW device_info_view IS 'Vue complète des informations d''appareil avec télémétrie et statut';
COMMENT ON FUNCTION provision_device IS 'Provisionne un nouvel appareil avec génération automatique de credentials';
COMMENT ON FUNCTION authenticate_device IS 'Authentifie un appareil via son token d''accès';
COMMENT ON FUNCTION update_device_connectivity_status IS 'Met à jour le statut de connectivité basé sur last_seen';
