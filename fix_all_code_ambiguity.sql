-- Correction complète de toutes les ambiguïtés sur la colonne 'code'
-- À exécuter dans Supabase SQL Editor

-- 1. Supprimer et recréer generate_manufacturer_access_code
DROP FUNCTION IF EXISTS generate_manufacturer_access_code(UUID, INTEGER);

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

        -- Vérifier que le code n'existe pas déjà (CORRECTION: ajout du nom de table)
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


-- 2. Supprimer et recréer use_manufacturer_access_code
DROP FUNCTION IF EXISTS use_manufacturer_access_code(VARCHAR);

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

    -- Récupérer le code d'accès (CORRECTION: ajout du nom de table)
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
