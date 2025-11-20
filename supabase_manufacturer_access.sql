-- Table pour les codes d'accès temporaires des constructeurs
CREATE TABLE IF NOT EXISTS manufacturer_access_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(8) UNIQUE NOT NULL,
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    revoked BOOLEAN DEFAULT FALSE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    revoked_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table pour les sessions actives des constructeurs
CREATE TABLE IF NOT EXISTS manufacturer_temp_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    access_code_id UUID NOT NULL REFERENCES manufacturer_access_codes(id) ON DELETE CASCADE,
    manufacturer_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_manufacturer_access_codes_laboratory ON manufacturer_access_codes(laboratory_id);
CREATE INDEX IF NOT EXISTS idx_manufacturer_access_codes_code ON manufacturer_access_codes(code);
CREATE INDEX IF NOT EXISTS idx_manufacturer_temp_sessions_manufacturer ON manufacturer_temp_sessions(manufacturer_user_id);
CREATE INDEX IF NOT EXISTS idx_manufacturer_temp_sessions_laboratory ON manufacturer_temp_sessions(laboratory_id);
CREATE INDEX IF NOT EXISTS idx_manufacturer_temp_sessions_active ON manufacturer_temp_sessions(is_active, expires_at);

-- RLS Policies pour manufacturer_access_codes
ALTER TABLE manufacturer_access_codes ENABLE ROW LEVEL SECURITY;

-- Les admins du labo peuvent voir leurs codes
CREATE POLICY "Lab admins can view their codes" ON manufacturer_access_codes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = manufacturer_access_codes.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Les admins du labo peuvent créer des codes
CREATE POLICY "Lab admins can create codes" ON manufacturer_access_codes
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = manufacturer_access_codes.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Les admins du labo peuvent mettre à jour leurs codes (révoquer)
CREATE POLICY "Lab admins can update their codes" ON manufacturer_access_codes
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = manufacturer_access_codes.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Les admins du labo peuvent supprimer leurs codes
CREATE POLICY "Lab admins can delete their codes" ON manufacturer_access_codes
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = manufacturer_access_codes.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- RLS Policies pour manufacturer_temp_sessions
ALTER TABLE manufacturer_temp_sessions ENABLE ROW LEVEL SECURITY;

-- Les admins du labo peuvent voir les sessions actives
CREATE POLICY "Lab admins can view sessions" ON manufacturer_temp_sessions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = manufacturer_temp_sessions.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Les constructeurs peuvent voir leurs propres sessions
CREATE POLICY "Manufacturers can view their sessions" ON manufacturer_temp_sessions
    FOR SELECT USING (
        manufacturer_user_id = auth.uid()
    );

-- Les constructeurs peuvent créer des sessions
CREATE POLICY "Manufacturers can create sessions" ON manufacturer_temp_sessions
    FOR INSERT WITH CHECK (
        manufacturer_user_id = auth.uid()
    );

-- Les admins peuvent mettre à jour les sessions (révoquer)
CREATE POLICY "Lab admins can update sessions" ON manufacturer_temp_sessions
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = manufacturer_temp_sessions.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Fonction pour générer un code d'accès unique
CREATE OR REPLACE FUNCTION generate_manufacturer_access_code(
    p_laboratory_id UUID,
    p_duration_minutes INTEGER DEFAULT 30
)
RETURNS TABLE (
    code VARCHAR(8),
    expires_at TIMESTAMP WITH TIME ZONE,
    laboratory_name TEXT
) AS $$
DECLARE
    v_code VARCHAR(8);
    v_expires_at TIMESTAMP WITH TIME ZONE;
    v_lab_name TEXT;
    v_max_attempts INTEGER := 10;
    v_attempts INTEGER := 0;
BEGIN
    -- Vérifier que l'utilisateur est admin du labo
    IF NOT EXISTS (
        SELECT 1 FROM user_laboratories
        WHERE laboratory_id = p_laboratory_id
        AND user_id = auth.uid()
        AND is_admin = TRUE
    ) THEN
        RAISE EXCEPTION 'Non autorisé: vous devez être administrateur du laboratoire';
    END IF;

    -- Récupérer le nom du labo
    SELECT name INTO v_lab_name FROM laboratories WHERE id = p_laboratory_id;

    -- Calculer l'expiration
    v_expires_at := NOW() + (p_duration_minutes || ' minutes')::INTERVAL;

    -- Générer un code unique
    LOOP
        v_attempts := v_attempts + 1;
        IF v_attempts > v_max_attempts THEN
            RAISE EXCEPTION 'Impossible de générer un code unique';
        END IF;

        -- Générer un code aléatoire de 8 caractères (lettres majuscules et chiffres)
        v_code := UPPER(SUBSTRING(MD5(RANDOM()::TEXT || CLOCK_TIMESTAMP()::TEXT) FROM 1 FOR 8));

        -- Vérifier que le code n'existe pas déjà
        IF NOT EXISTS (SELECT 1 FROM manufacturer_access_codes WHERE manufacturer_access_codes.code = v_code) THEN
            EXIT;
        END IF;
    END LOOP;

    -- Insérer le code
    INSERT INTO manufacturer_access_codes (
        code,
        laboratory_id,
        created_by,
        expires_at
    ) VALUES (
        v_code,
        p_laboratory_id,
        auth.uid(),
        v_expires_at
    );

    RETURN QUERY SELECT v_code, v_expires_at, v_lab_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour utiliser un code d'accès
CREATE OR REPLACE FUNCTION use_manufacturer_access_code(
    p_code VARCHAR(8)
)
RETURNS TABLE (
    success BOOLEAN,
    session_id UUID,
    laboratory_id UUID,
    laboratory_name TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT
) AS $$
DECLARE
    v_access_code manufacturer_access_codes;
    v_session_id UUID;
    v_lab_name TEXT;
    v_session_expires_at TIMESTAMP WITH TIME ZONE;
    v_user_role TEXT;
BEGIN
    -- Vérifier que l'utilisateur est un constructeur
    SELECT role INTO v_user_role FROM profiles WHERE id = auth.uid();
    IF v_user_role != 'manufacturer' THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Seuls les constructeurs peuvent utiliser des codes d''accès';
        RETURN;
    END IF;

    -- Récupérer le code d'accès
    SELECT * INTO v_access_code
    FROM manufacturer_access_codes
    WHERE manufacturer_access_codes.code = UPPER(p_code)
    FOR UPDATE;

    -- Vérifier que le code existe
    IF v_access_code.id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code invalide';
        RETURN;
    END IF;

    -- Vérifier que le code n'est pas expiré
    IF v_access_code.expires_at < NOW() THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code expiré';
        RETURN;
    END IF;

    -- Vérifier que le code n'est pas révoqué
    IF v_access_code.revoked THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code révoqué';
        RETURN;
    END IF;

    -- Vérifier que le code n'a pas déjà été utilisé par quelqu'un d'autre
    IF v_access_code.used_by IS NOT NULL AND v_access_code.used_by != auth.uid() THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code déjà utilisé par un autre utilisateur';
        RETURN;
    END IF;

    -- Marquer le code comme utilisé si première utilisation
    IF v_access_code.used_by IS NULL THEN
        UPDATE manufacturer_access_codes
        SET used_by = auth.uid(), used_at = NOW(), updated_at = NOW()
        WHERE id = v_access_code.id;
    END IF;

    -- Récupérer le nom du labo
    SELECT name INTO v_lab_name FROM laboratories WHERE id = v_access_code.laboratory_id;

    -- Calculer l'expiration de la session (30 minutes)
    v_session_expires_at := NOW() + INTERVAL '30 minutes';

    -- Créer une session temporaire
    INSERT INTO manufacturer_temp_sessions (
        access_code_id,
        manufacturer_user_id,
        laboratory_id,
        expires_at
    ) VALUES (
        v_access_code.id,
        auth.uid(),
        v_access_code.laboratory_id,
        v_session_expires_at
    )
    RETURNING id INTO v_session_id;

    RETURN QUERY SELECT TRUE, v_session_id, v_access_code.laboratory_id, v_lab_name, v_session_expires_at, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour révoquer un code d'accès et toutes ses sessions
CREATE OR REPLACE FUNCTION revoke_manufacturer_access_code(
    p_code_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Vérifier que l'utilisateur est admin du labo
    IF NOT EXISTS (
        SELECT 1 FROM manufacturer_access_codes mac
        JOIN user_laboratories ul ON ul.laboratory_id = mac.laboratory_id
        WHERE mac.id = p_code_id
        AND ul.user_id = auth.uid()
        AND ul.is_admin = TRUE
    ) THEN
        RAISE EXCEPTION 'Non autorisé';
    END IF;

    -- Révoquer le code
    UPDATE manufacturer_access_codes
    SET revoked = TRUE, revoked_at = NOW(), revoked_by = auth.uid(), updated_at = NOW()
    WHERE id = p_code_id;

    -- Désactiver toutes les sessions actives liées à ce code
    UPDATE manufacturer_temp_sessions
    SET is_active = FALSE
    WHERE access_code_id = p_code_id AND is_active = TRUE;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si une session est valide
CREATE OR REPLACE FUNCTION verify_manufacturer_session(
    p_session_id UUID
)
RETURNS TABLE (
    is_valid BOOLEAN,
    laboratory_id UUID,
    expires_at TIMESTAMP WITH TIME ZONE,
    time_remaining_minutes INTEGER
) AS $$
DECLARE
    v_session manufacturer_temp_sessions;
BEGIN
    -- Récupérer la session
    SELECT * INTO v_session
    FROM manufacturer_temp_sessions
    WHERE id = p_session_id
    AND manufacturer_user_id = auth.uid();

    -- Vérifier que la session existe
    IF v_session.id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TIMESTAMP WITH TIME ZONE, NULL::INTEGER;
        RETURN;
    END IF;

    -- Vérifier que la session n'est pas expirée et est active
    IF v_session.expires_at < NOW() OR NOT v_session.is_active THEN
        -- Désactiver la session si expirée
        UPDATE manufacturer_temp_sessions
        SET is_active = FALSE
        WHERE id = p_session_id;

        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TIMESTAMP WITH TIME ZONE, NULL::INTEGER;
        RETURN;
    END IF;

    -- Mettre à jour la dernière activité
    UPDATE manufacturer_temp_sessions
    SET last_activity = NOW()
    WHERE id = p_session_id;

    -- Retourner les infos de la session
    RETURN QUERY SELECT
        TRUE,
        v_session.laboratory_id,
        v_session.expires_at,
        EXTRACT(EPOCH FROM (v_session.expires_at - NOW()))::INTEGER / 60;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction automatique pour nettoyer les sessions expirées (à appeler via cron)
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    -- Désactiver les sessions expirées
    UPDATE manufacturer_temp_sessions
    SET is_active = FALSE
    WHERE expires_at < NOW() AND is_active = TRUE;

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
