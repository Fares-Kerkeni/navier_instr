-- Schéma IoT complet pour les données des appareils de prélèvement d'air
-- Conforme à NF X 43-050 (2024)
-- À exécuter dans Supabase SQL Editor

-- ==========================================
-- 1. TYPES ÉNUMÉRÉS (avec IF NOT EXISTS)
-- ==========================================

-- Type d'alerte
DO $$ BEGIN
    CREATE TYPE alert_type AS ENUM (
        't-h',      -- Temperature high
        't-l',      -- Temperature low
        'bph',      -- Back pressure high
        'bpl',      -- Back pressure low
        'h-h',      -- Humidity high
        'h-l',      -- Humidity low
        'aph',      -- Atmospheric pressure high
        'apl',      -- Atmospheric pressure low
        'f-h',      -- Flow high
        'f-l',      -- Flow low
        'lb',       -- Low battery
        'sv-h',     -- Service limits exceeded
        'fd',       -- Fall down
        'mv-l',     -- Movement low
        'sv-r',     -- Service reminder
        'rf'        -- Restart after fault
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Sévérité d'alerte
DO $$ BEGIN
    CREATE TYPE alert_severity AS ENUM ('crt', 'n-crt');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Statut d'échantillonnage
DO $$ BEGIN
    CREATE TYPE sampling_status AS ENUM ('In', 'Comp', 'Canc');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Type de stratégie
DO $$ BEGIN
    CREATE TYPE strategy_type AS ENUM ('Client', 'Other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Type de localisation
DO $$ BEGIN
    CREATE TYPE location_type AS ENUM ('In', 'Out');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Type d'objectif
DO $$ BEGIN
    CREATE TYPE purpose_type AS ENUM ('Diag', 'Base', 'Comp', 'Other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Source d'amiante
DO $$ BEGIN
    CREATE TYPE asbestos_source AS ENUM ('Delib', 'Nat', 'No');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ==========================================
-- 2. TABLE PRINCIPALE: device_telemetry
-- ==========================================
-- Stocke toutes les données de télémétrie en temps réel

CREATE TABLE IF NOT EXISTS device_telemetry (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,

    -- Timestamp
    ts BIGINT NOT NULL, -- Unix timestamp en millisecondes
    received_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Mesures en temps réel
    temperature NUMERIC(5,2), -- °C
    pressure NUMERIC(6,2), -- hPa
    humidity NUMERIC(5,2), -- %
    flow_rate NUMERIC(5,2), -- L/min
    back_pressure NUMERIC(6,2), -- Pa
    battery_level NUMERIC(5,2), -- %

    -- Position GPS
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),

    -- Métadonnées
    metadata JSONB DEFAULT '{}'::jsonb,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_telemetry_device_ts ON device_telemetry(device_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_received_at ON device_telemetry(received_at DESC);

-- ==========================================
-- 3. TABLE: device_alerts
-- ==========================================
-- Stocke les alertes critiques et non-critiques

CREATE TABLE IF NOT EXISTS device_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,

    -- Type et sévérité
    alert_type alert_type NOT NULL,
    severity alert_severity NOT NULL,

    -- Valeur et timestamp
    value NUMERIC,
    ts BIGINT NOT NULL,

    -- Position au moment de l'alerte
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),

    -- État de l'appareil
    state TEXT, -- 'dis' (disabled), 'OK', etc.
    details TEXT, -- Message détaillé

    -- Gestion de l'alerte
    is_acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by UUID REFERENCES profiles(id),
    acknowledged_at TIMESTAMP WITH TIME ZONE,

    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_alerts_device_ts ON device_alerts(device_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON device_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_acknowledged ON device_alerts(is_acknowledged);

-- ==========================================
-- 4. TABLE: sampling_reports
-- ==========================================
-- Rapports de prélèvement de 24h conformes NF X 43-050

CREATE TABLE IF NOT EXISTS sampling_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,

    -- Identifiants
    sample_id TEXT, -- s_id: SAM-20231015-0001
    report_number TEXT, -- Numéro de rapport
    sampling_date DATE, -- s_date
    status sampling_status, -- stat

    -- Stratégie
    strategy_type strategy_type, -- s_type
    case_number TEXT, -- c_num (optionnel)
    organization TEXT, -- org
    technician_signature TEXT, -- t_sig (Base64)

    -- Localisation
    sampling_location TEXT, -- Lieu d'échantillonnage
    address TEXT, -- addr
    building_floor TEXT, -- b_flr (optionnel)
    gps_coordinates POINT, -- gps (lat, lon)
    location_type location_type, -- l_type

    -- Objectif
    purpose_type purpose_type, -- p_type
    sampling_device TEXT, -- s_dev (CATHA-Thor, etc.)

    -- Débits
    flow_rate_initial NUMERIC(4,2) CHECK (flow_rate_initial IS NULL OR flow_rate_initial BETWEEN 5.0 AND 10.0), -- f_init
    flow_rate_final NUMERIC(4,2) CHECK (flow_rate_final IS NULL OR flow_rate_final BETWEEN 5.0 AND 10.0), -- f_fin
    flow_rate_avg NUMERIC(4,2), -- f_avg (calculé)
    total_volume NUMERIC(10,2), -- t_vol (L)

    -- Remise en suspension
    resuspension_performed BOOLEAN, -- r_per
    resuspension_desc TEXT, -- r_desc (optionnel)
    continuous_resuspension BOOLEAN, -- c_res (optionnel)
    resumption_duration INTEGER, -- r_dur (minutes, optionnel)

    -- Conditions
    special_conditions TEXT, -- s_cond (optionnel)
    asbestos_source asbestos_source, -- a_src
    asbestos_details TEXT, -- a_det (optionnel)

    -- Mesures environnementales
    temperature NUMERIC(5,2) CHECK (temperature IS NULL OR temperature BETWEEN -20 AND 60), -- temp (°C)
    pressure NUMERIC(6,2) CHECK (pressure IS NULL OR pressure BETWEEN 800 AND 1100), -- pres (hPa)
    humidity NUMERIC(5,2) CHECK (humidity IS NULL OR humidity BETWEEN 0 AND 100), -- hum (%)

    -- Conditions environnementales (JSONB pour flexibilité)
    environmental_conditions JSONB,

    -- Conditions météo (optionnel)
    wind_direction TEXT, -- w_dir (N/S/E/W)
    wind_speed NUMERIC(5,2), -- w_spd (km/h)
    precipitation BOOLEAN, -- prec

    -- Pièces jointes
    media_attachment TEXT, -- m_att (Path/URL)

    -- Vérifications
    checks_substrate BOOLEAN, -- c_sub
    checks_flow BOOLEAN, -- c_flw

    -- Signature et rapport
    report_signature TEXT, -- r_sig (Base64)
    report_pdf_status TEXT DEFAULT 'Pend', -- r_pdf: Pend/Sent
    report_pdf_url TEXT,

    -- Conformité NF X 43-050
    nf_x_43_050_compliant BOOLEAN,

    -- Métadonnées
    raw_json JSONB, -- JSON complet reçu
    notes TEXT, -- Notes additionnelles

    -- Timestamps
    start_time TIMESTAMP WITH TIME ZONE, -- Début échantillonnage
    end_time TIMESTAMP WITH TIME ZONE, -- Fin échantillonnage
    sampling_started_at TIMESTAMP WITH TIME ZONE,
    sampling_ended_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Références utilisateur
    created_by UUID REFERENCES profiles(id)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_reports_device ON sampling_reports(device_id);
CREATE INDEX IF NOT EXISTS idx_reports_sample_id ON sampling_reports(sample_id);
CREATE INDEX IF NOT EXISTS idx_reports_date ON sampling_reports(sampling_date DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON sampling_reports(status);

-- ==========================================
-- 5. TABLE: device_config
-- ==========================================
-- Configuration lab envoyée aux appareils

CREATE TABLE IF NOT EXISTS device_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,

    -- Limites de température (°C)
    temp_limit_high INTEGER CHECK (temp_limit_high BETWEEN 20 AND 70),
    temp_limit_low INTEGER CHECK (temp_limit_low BETWEEN -20 AND 0),

    -- Limites de contre-pression
    back_pressure_limit_high INTEGER CHECK (back_pressure_limit_high BETWEEN -20 AND -80),
    back_pressure_limit_low INTEGER CHECK (back_pressure_limit_low BETWEEN -20 AND 0),

    -- Limites d'humidité (%)
    humidity_limit_high INTEGER CHECK (humidity_limit_high BETWEEN 60 AND 90),
    humidity_limit_low INTEGER CHECK (humidity_limit_low BETWEEN 0 AND 20),

    -- Limites de pression atmosphérique (hPa)
    atm_pressure_limit_high INTEGER CHECK (atm_pressure_limit_high BETWEEN 1050 AND 1100),
    atm_pressure_limit_low INTEGER CHECK (atm_pressure_limit_low BETWEEN 300 AND 500),

    -- Limites de débit (L/min)
    flow_limit_high INTEGER CHECK (flow_limit_high BETWEEN 2 AND 10),
    flow_limit_low INTEGER CHECK (flow_limit_low BETWEEN -2 AND -10),

    -- Configuration des alertes
    alerts_enabled BOOLEAN DEFAULT TRUE,
    critical_alerts_disable_device BOOLEAN DEFAULT TRUE,

    -- Configuration de l'échantillonnage
    sampling_interval INTEGER DEFAULT 15, -- secondes
    telemetry_interval INTEGER DEFAULT 60, -- secondes

    -- JSON complet de config
    config_json JSONB,

    -- Statut d'application
    is_active BOOLEAN DEFAULT TRUE,
    applied_at TIMESTAMP WITH TIME ZONE,
    acknowledged_by_device BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_config_device ON device_config(device_id);
CREATE INDEX IF NOT EXISTS idx_config_active ON device_config(is_active);

-- ==========================================
-- 6. TABLE: device_service_counters
-- ==========================================
-- Compteurs de maintenance et service

CREATE TABLE IF NOT EXISTS device_service_counters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,

    -- Compteurs
    total_hours NUMERIC(10,2) DEFAULT 0, -- Heures totales de fonctionnement
    total_volume NUMERIC(15,2) DEFAULT 0, -- Volume total prélevé (L)
    sampling_count INTEGER DEFAULT 0, -- Nombre de prélèvements

    -- Maintenance
    last_service_date DATE,
    next_service_date DATE,
    service_hours_limit INTEGER DEFAULT 5000, -- Limite heures avant maintenance

    -- Alertes de service
    service_alert_enabled BOOLEAN DEFAULT TRUE,
    service_reminder_hours INTEGER DEFAULT 4950, -- Rappel 50h avant

    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_service_device ON device_service_counters(device_id);

-- ==========================================
-- 7. TABLE: device_error_logs
-- ==========================================
-- Logs d'erreurs et événements

CREATE TABLE IF NOT EXISTS device_error_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,

    -- Erreur
    error_code TEXT,
    error_message TEXT NOT NULL,
    severity alert_severity NOT NULL,

    -- Context
    ts BIGINT,
    context JSONB,

    -- Position
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_errors_device_ts ON device_error_logs(device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_errors_severity ON device_error_logs(severity);

-- ==========================================
-- 8. FONCTION: Insérer télémétrie depuis MQTT
-- ==========================================

CREATE OR REPLACE FUNCTION insert_device_telemetry(
    p_device_serial TEXT,
    p_data JSONB
)
RETURNS TABLE (
    success BOOLEAN,
    telemetry_id UUID,
    error_message TEXT
) AS $$
DECLARE
    v_device_id UUID;
    v_telemetry_id UUID;
BEGIN
    -- Trouver l'appareil
    SELECT id INTO v_device_id
    FROM devices
    WHERE serial_number = p_device_serial;

    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, 'Appareil introuvable'::TEXT;
        RETURN;
    END IF;

    -- Insérer télémétrie
    INSERT INTO device_telemetry (
        device_id,
        ts,
        temperature,
        pressure,
        humidity,
        flow_rate,
        back_pressure,
        battery_level,
        latitude,
        longitude,
        metadata
    ) VALUES (
        v_device_id,
        (p_data->>'ts')::BIGINT,
        (p_data->>'temp')::NUMERIC,
        (p_data->>'pres')::NUMERIC,
        (p_data->>'hum')::NUMERIC,
        (p_data->>'flow')::NUMERIC,
        (p_data->>'bp')::NUMERIC,
        (p_data->>'bat_lev')::NUMERIC,
        (p_data->'pos'->>'lat')::NUMERIC,
        (p_data->'pos'->>'lon')::NUMERIC,
        p_data
    )
    RETURNING id INTO v_telemetry_id;

    -- Mettre à jour last_seen du device
    UPDATE devices
    SET last_seen = to_timestamp((p_data->>'ts')::BIGINT / 1000),
        status = 'active',
        updated_at = NOW()
    WHERE id = v_device_id;

    RETURN QUERY SELECT TRUE, v_telemetry_id, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 9. FONCTION: Insérer alerte depuis MQTT
-- ==========================================

CREATE OR REPLACE FUNCTION insert_device_alert(
    p_device_serial TEXT,
    p_alert_data JSONB
)
RETURNS TABLE (
    success BOOLEAN,
    alert_id UUID,
    error_message TEXT
) AS $$
DECLARE
    v_device_id UUID;
    v_alert_id UUID;
BEGIN
    SELECT id INTO v_device_id
    FROM devices
    WHERE serial_number = p_device_serial;

    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, 'Appareil introuvable'::TEXT;
        RETURN;
    END IF;

    INSERT INTO device_alerts (
        device_id,
        alert_type,
        severity,
        value,
        ts,
        latitude,
        longitude,
        state,
        details
    ) VALUES (
        v_device_id,
        (p_alert_data->>'alr')::alert_type,
        (p_alert_data->>'svr')::alert_severity,
        (p_alert_data->>'val')::NUMERIC,
        (p_alert_data->>'ts')::BIGINT,
        (p_alert_data->'pos'->>'lat')::NUMERIC,
        (p_alert_data->'pos'->>'lon')::NUMERIC,
        p_alert_data->>'st',
        p_alert_data->>'dt'
    )
    RETURNING id INTO v_alert_id;

    -- Si critique, mettre à jour le statut
    IF (p_alert_data->>'svr') = 'crt' THEN
        UPDATE devices
        SET status = 'error',
            updated_at = NOW()
        WHERE id = v_device_id;
    END IF;

    RETURN QUERY SELECT TRUE, v_alert_id, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 10. RLS POLICIES
-- ==========================================

-- Télémétrie
ALTER TABLE device_telemetry ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view telemetry for their lab devices" ON device_telemetry;
CREATE POLICY "Users can view telemetry for their lab devices"
ON device_telemetry FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = device_telemetry.device_id
          AND ul.user_id = auth.uid()
    )
);

-- Alertes
ALTER TABLE device_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view alerts for their lab devices" ON device_alerts;
CREATE POLICY "Users can view alerts for their lab devices"
ON device_alerts FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = device_alerts.device_id
          AND ul.user_id = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can update alerts for their lab devices" ON device_alerts;
CREATE POLICY "Users can update alerts for their lab devices"
ON device_alerts FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = device_alerts.device_id
          AND ul.user_id = auth.uid()
    )
);

-- Rapports
ALTER TABLE sampling_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view reports for their lab devices" ON sampling_reports;
CREATE POLICY "Users can view reports for their lab devices"
ON sampling_reports FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = sampling_reports.device_id
          AND ul.user_id = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can create reports for their lab devices" ON sampling_reports;
CREATE POLICY "Users can create reports for their lab devices"
ON sampling_reports FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = sampling_reports.device_id
          AND ul.user_id = auth.uid()
    )
);

-- Config
ALTER TABLE device_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view config for their lab devices" ON device_config;
CREATE POLICY "Users can view config for their lab devices"
ON device_config FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = device_config.device_id
          AND ul.user_id = auth.uid()
    )
);

DROP POLICY IF EXISTS "Lab admins can manage config" ON device_config;
CREATE POLICY "Lab admins can manage config"
ON device_config FOR ALL TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = device_config.device_id
          AND ul.user_id = auth.uid()
          AND ul.is_admin = TRUE
    )
);

-- Service counters
ALTER TABLE device_service_counters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view service counters for their lab devices" ON device_service_counters;
CREATE POLICY "Users can view service counters for their lab devices"
ON device_service_counters FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = device_service_counters.device_id
          AND ul.user_id = auth.uid()
    )
);

-- Error logs
ALTER TABLE device_error_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view error logs for their lab devices" ON device_error_logs;
CREATE POLICY "Users can view error logs for their lab devices"
ON device_error_logs FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM devices d
        JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
        WHERE d.id = device_error_logs.device_id
          AND ul.user_id = auth.uid()
    )
);

-- Vérifier les tables créées
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'device_telemetry',
    'device_alerts',
    'sampling_reports',
    'device_config',
    'device_service_counters',
    'device_error_logs'
  )
ORDER BY table_name;
