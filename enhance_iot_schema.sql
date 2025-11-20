-- Améliorations du schéma IoT inspirées de ThingsBoard
-- À exécuter après create_iot_data_schema.sql

-- 1. Ajouter des indexes pour optimiser les performances
CREATE INDEX IF NOT EXISTS idx_device_telemetry_ts ON device_telemetry(ts DESC);
CREATE INDEX IF NOT EXISTS idx_device_telemetry_device_ts ON device_telemetry(device_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_device_alerts_device_severity ON device_alerts(device_id, severity, is_resolved);
CREATE INDEX IF NOT EXISTS idx_device_alerts_ts ON device_alerts(ts DESC);
CREATE INDEX IF NOT EXISTS idx_sampling_reports_device_date ON sampling_reports(device_id, sampling_date DESC);
CREATE INDEX IF NOT EXISTS idx_sampling_reports_status ON sampling_reports(status);

-- 2. Ajouter une table pour les événements de cycle de vie des appareils
CREATE TABLE IF NOT EXISTS device_lifecycle_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- 'CONNECTED', 'DISCONNECTED', 'ACTIVATED', 'DEACTIVATED', 'PROVISIONED'
    success BOOLEAN NOT NULL,
    error_message TEXT,
    ts BIGINT NOT NULL, -- Unix timestamp en millisecondes
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_lifecycle_device_ts ON device_lifecycle_events(device_id, ts DESC);

-- 3. Ajouter une table pour les événements d'erreur détaillés
CREATE TABLE IF NOT EXISTS device_detailed_errors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    method VARCHAR(255) NOT NULL, -- Méthode/fonction qui a causé l'erreur
    error_type VARCHAR(100), -- Type d'erreur (NETWORK, SENSOR, CALIBRATION, etc.)
    error_message TEXT NOT NULL,
    stack_trace TEXT,
    metadata JSONB,
    ts BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_detailed_errors_device_ts ON device_detailed_errors(device_id, ts DESC);

-- 4. Ajouter une table pour les statistiques d'appareil (similaire à ThingsBoard stats_event)
CREATE TABLE IF NOT EXISTS device_statistics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    period_start BIGINT NOT NULL, -- Début de la période (timestamp)
    period_end BIGINT NOT NULL, -- Fin de la période (timestamp)
    messages_sent BIGINT DEFAULT 0,
    messages_received BIGINT DEFAULT 0,
    errors_occurred BIGINT DEFAULT 0,
    telemetry_points INTEGER DEFAULT 0,
    alerts_raised INTEGER DEFAULT 0,
    uptime_seconds INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_statistics_device_period ON device_statistics(device_id, period_start DESC);

-- 5. Ajouter une table pour les attributs d'appareil (comme attribute_kv dans ThingsBoard)
CREATE TABLE IF NOT EXISTS device_attributes (
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    attribute_type INTEGER NOT NULL, -- 1=CLIENT_SIDE, 2=SERVER_SIDE, 3=SHARED
    attribute_key VARCHAR(255) NOT NULL,
    bool_value BOOLEAN,
    string_value TEXT,
    long_value BIGINT,
    double_value DOUBLE PRECISION,
    json_value JSONB,
    last_update_ts BIGINT NOT NULL,
    PRIMARY KEY (device_id, attribute_type, attribute_key)
);

CREATE INDEX idx_device_attributes_type ON device_attributes(device_id, attribute_type);

-- 6. Ajouter une table pour les commandes RPC (Remote Procedure Call)
CREATE TABLE IF NOT EXISTS device_rpc_commands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    method VARCHAR(255) NOT NULL, -- Nom de la méthode RPC
    params JSONB, -- Paramètres de la commande
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, SENT, SUCCESS, FAILED, EXPIRED
    request_time BIGINT NOT NULL,
    response_time BIGINT,
    expiration_time BIGINT NOT NULL,
    response JSONB,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_rpc_device_status ON device_rpc_commands(device_id, status);
CREATE INDEX idx_device_rpc_expiration ON device_rpc_commands(expiration_time);

-- 7. Ajouter une table pour les relations entre appareils (hiérarchie, groupes, etc.)
CREATE TABLE IF NOT EXISTS device_relations (
    from_device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    to_device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    relation_type VARCHAR(100) NOT NULL, -- 'CONTAINS', 'MANAGES', 'PARENT_OF', 'SIBLING', etc.
    relation_group VARCHAR(100) DEFAULT 'COMMON',
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (from_device_id, to_device_id, relation_type)
);

CREATE INDEX idx_device_relations_from ON device_relations(from_device_id, relation_type);
CREATE INDEX idx_device_relations_to ON device_relations(to_device_id, relation_type);

-- 8. Ajouter une table pour les notifications d'appareil
CREATE TABLE IF NOT EXISTS device_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    notification_type VARCHAR(100) NOT NULL, -- 'ALARM', 'INFO', 'WARNING', 'MAINTENANCE'
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(50) NOT NULL, -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_notifications_device_unread ON device_notifications(device_id, is_read, created_at DESC);

-- 9. Ajouter une vue pour les dernières valeurs de télémétrie (similaire à ts_kv_latest)
CREATE OR REPLACE VIEW device_telemetry_latest AS
SELECT DISTINCT ON (device_id)
    device_id,
    ts,
    received_at,
    temperature,
    pressure,
    humidity,
    flow_rate,
    back_pressure,
    battery_level,
    latitude,
    longitude
FROM device_telemetry
ORDER BY device_id, ts DESC;

-- 10. Ajouter une fonction pour nettoyer les anciennes données de télémétrie (comme dans ThingsBoard)
CREATE OR REPLACE FUNCTION cleanup_old_telemetry(
    p_device_id UUID,
    p_days_to_keep INTEGER DEFAULT 90
) RETURNS INTEGER AS $$
DECLARE
    v_cutoff_ts BIGINT;
    v_deleted_count INTEGER;
BEGIN
    -- Calculer le timestamp de coupure (en millisecondes)
    v_cutoff_ts := (EXTRACT(EPOCH FROM NOW() - (p_days_to_keep || ' days')::INTERVAL) * 1000)::BIGINT;

    -- Supprimer les anciennes données
    WITH deleted AS (
        DELETE FROM device_telemetry
        WHERE device_id = p_device_id
        AND ts < v_cutoff_ts
        RETURNING *
    )
    SELECT COUNT(*) INTO v_deleted_count FROM deleted;

    RETURN v_deleted_count;
END;
$$ LANGUAGE plpgsql;

-- 11. Ajouter une fonction pour obtenir les statistiques d'un appareil
CREATE OR REPLACE FUNCTION get_device_stats(
    p_device_id UUID,
    p_hours INTEGER DEFAULT 24
) RETURNS JSONB AS $$
DECLARE
    v_cutoff_ts BIGINT;
    v_stats JSONB;
BEGIN
    v_cutoff_ts := (EXTRACT(EPOCH FROM NOW() - (p_hours || ' hours')::INTERVAL) * 1000)::BIGINT;

    SELECT jsonb_build_object(
        'telemetry_count', COUNT(DISTINCT t.id),
        'alerts_count', COUNT(DISTINCT a.id),
        'avg_temperature', AVG(t.temperature),
        'min_temperature', MIN(t.temperature),
        'max_temperature', MAX(t.temperature),
        'avg_humidity', AVG(t.humidity),
        'avg_battery', AVG(t.battery_level),
        'critical_alerts', COUNT(*) FILTER (WHERE a.severity = 'crt'),
        'period_hours', p_hours
    ) INTO v_stats
    FROM device_telemetry t
    LEFT JOIN device_alerts a ON a.device_id = t.device_id AND a.ts >= v_cutoff_ts
    WHERE t.device_id = p_device_id
    AND t.ts >= v_cutoff_ts;

    RETURN v_stats;
END;
$$ LANGUAGE plpgsql;

-- 12. Ajouter une table pour l'historique des mises à jour de configuration
CREATE TABLE IF NOT EXISTS device_config_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    config_id UUID NOT NULL,
    changed_by UUID REFERENCES profiles(id),
    changes JSONB NOT NULL, -- Détails des changements
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_config_history_device ON device_config_history(device_id, applied_at DESC);

-- 13. Ajouter des colonnes manquantes à la table devices
ALTER TABLE devices ADD COLUMN IF NOT EXISTS device_data JSONB DEFAULT '{}'::jsonb;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS additional_info JSONB DEFAULT '{}'::jsonb;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS last_activity_time BIGINT;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS last_connect_time BIGINT;
ALTER TABLE devices ADD COLUMN IF NOT EXISTS last_disconnect_time BIGINT;

-- 14. Ajouter une table pour les files d'attente de messages (pour MQTT)
CREATE TABLE IF NOT EXISTS device_message_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    message_type VARCHAR(50) NOT NULL, -- 'TELEMETRY', 'COMMAND', 'CONFIG', 'ALERT'
    payload JSONB NOT NULL,
    priority INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'PENDING', -- PENDING, PROCESSING, SENT, FAILED
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ
);

CREATE INDEX idx_device_message_queue_device_status ON device_message_queue(device_id, status);
CREATE INDEX idx_device_message_queue_priority ON device_message_queue(priority DESC, created_at ASC);

-- 15. Créer des politiques RLS pour les nouvelles tables
ALTER TABLE device_lifecycle_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_detailed_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_rpc_commands ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_config_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_message_queue ENABLE ROW LEVEL SECURITY;

-- Politiques pour device_lifecycle_events
CREATE POLICY device_lifecycle_events_lab_users ON device_lifecycle_events
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_lifecycle_events.device_id
            AND ul.user_id = auth.uid()
        )
    );

-- Politiques pour device_detailed_errors
CREATE POLICY device_detailed_errors_lab_users ON device_detailed_errors
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_detailed_errors.device_id
            AND ul.user_id = auth.uid()
        )
    );

-- Politiques pour device_statistics
CREATE POLICY device_statistics_lab_users ON device_statistics
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_statistics.device_id
            AND ul.user_id = auth.uid()
        )
    );

-- Politiques pour device_attributes
CREATE POLICY device_attributes_lab_users ON device_attributes
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_attributes.device_id
            AND ul.user_id = auth.uid()
        )
    );

-- Politiques pour device_rpc_commands
CREATE POLICY device_rpc_commands_lab_admins ON device_rpc_commands
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_rpc_commands.device_id
            AND ul.user_id = auth.uid()
            AND ul.is_admin = TRUE
        )
    );

-- Politiques pour device_relations
CREATE POLICY device_relations_lab_users ON device_relations
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE (d.id = device_relations.from_device_id OR d.id = device_relations.to_device_id)
            AND ul.user_id = auth.uid()
        )
    );

-- Politiques pour device_notifications
CREATE POLICY device_notifications_lab_users ON device_notifications
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_notifications.device_id
            AND ul.user_id = auth.uid()
        )
    );

-- Politiques pour device_config_history
CREATE POLICY device_config_history_lab_users ON device_config_history
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_config_history.device_id
            AND ul.user_id = auth.uid()
        )
    );

-- Politiques pour device_message_queue
CREATE POLICY device_message_queue_lab_admins ON device_message_queue
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_laboratories ul ON ul.laboratory_id = d.laboratory_id
            WHERE d.id = device_message_queue.device_id
            AND ul.user_id = auth.uid()
            AND ul.is_admin = TRUE
        )
    );

-- 16. Ajouter une fonction trigger pour mettre à jour last_activity_time
CREATE OR REPLACE FUNCTION update_device_last_activity()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE devices
    SET last_activity_time = NEW.ts
    WHERE id = NEW.device_id
    AND (last_activity_time IS NULL OR last_activity_time < NEW.ts);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger sur device_telemetry
DROP TRIGGER IF EXISTS trigger_update_device_activity ON device_telemetry;
CREATE TRIGGER trigger_update_device_activity
    AFTER INSERT ON device_telemetry
    FOR EACH ROW
    EXECUTE FUNCTION update_device_last_activity();

-- 17. Ajouter une fonction pour obtenir l'état de santé d'un appareil
CREATE OR REPLACE FUNCTION get_device_health_status(p_device_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_health JSONB;
    v_last_seen BIGINT;
    v_battery_level NUMERIC;
    v_recent_errors INTEGER;
    v_unack_alerts INTEGER;
BEGIN
    -- Récupérer la dernière activité
    SELECT MAX(ts) INTO v_last_seen
    FROM device_telemetry
    WHERE device_id = p_device_id;

    -- Récupérer le niveau de batterie
    SELECT battery_level INTO v_battery_level
    FROM device_telemetry
    WHERE device_id = p_device_id
    ORDER BY ts DESC
    LIMIT 1;

    -- Compter les erreurs récentes (dernières 24h)
    SELECT COUNT(*) INTO v_recent_errors
    FROM device_error_logs
    WHERE device_id = p_device_id
    AND created_at > NOW() - INTERVAL '24 hours';

    -- Compter les alertes non acquittées
    SELECT COUNT(*) INTO v_unack_alerts
    FROM device_alerts
    WHERE device_id = p_device_id
    AND is_acknowledged = FALSE
    AND is_resolved = FALSE;

    -- Calculer le statut de santé
    v_health := jsonb_build_object(
        'last_seen_ts', v_last_seen,
        'last_seen_ago_minutes', EXTRACT(EPOCH FROM (NOW() - to_timestamp(v_last_seen / 1000))) / 60,
        'battery_level', v_battery_level,
        'battery_status', CASE
            WHEN v_battery_level IS NULL THEN 'unknown'
            WHEN v_battery_level < 10 THEN 'critical'
            WHEN v_battery_level < 20 THEN 'low'
            WHEN v_battery_level < 50 THEN 'medium'
            ELSE 'good'
        END,
        'recent_errors_24h', v_recent_errors,
        'unacknowledged_alerts', v_unack_alerts,
        'overall_status', CASE
            WHEN v_last_seen IS NULL THEN 'never_connected'
            WHEN (EXTRACT(EPOCH FROM NOW()) * 1000 - v_last_seen) > 3600000 THEN 'offline'
            WHEN v_battery_level < 10 OR v_unack_alerts > 5 THEN 'critical'
            WHEN v_battery_level < 20 OR v_recent_errors > 10 OR v_unack_alerts > 0 THEN 'warning'
            ELSE 'healthy'
        END
    );

    RETURN v_health;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE device_lifecycle_events IS 'Événements du cycle de vie des appareils (connexion, déconnexion, etc.)';
COMMENT ON TABLE device_detailed_errors IS 'Erreurs détaillées avec stack trace pour le débogage';
COMMENT ON TABLE device_statistics IS 'Statistiques agrégées par période pour chaque appareil';
COMMENT ON TABLE device_attributes IS 'Attributs configurables des appareils (client, serveur, partagés)';
COMMENT ON TABLE device_rpc_commands IS 'Commandes RPC envoyées aux appareils via MQTT';
COMMENT ON TABLE device_relations IS 'Relations et hiérarchies entre appareils';
COMMENT ON TABLE device_notifications IS 'Notifications générées par les appareils';
COMMENT ON TABLE device_message_queue IS 'File d''attente des messages à envoyer aux appareils';
COMMENT ON TABLE device_config_history IS 'Historique des changements de configuration';
