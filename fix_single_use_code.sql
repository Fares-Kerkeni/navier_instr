-- Correction: Code à usage unique avec session persistante
-- À exécuter dans Supabase SQL Editor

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
    v_access_code_id UUID;
    v_access_code_laboratory_id UUID;
    v_access_code_expires_at TIMESTAMP WITH TIME ZONE;
    v_access_code_used_by UUID;
    v_access_code_revoked BOOLEAN;
    v_existing_session_id UUID;
    v_existing_session_expires_at TIMESTAMP WITH TIME ZONE;
    v_session_id UUID;
    v_lab_name TEXT;
    v_session_expires_at TIMESTAMP WITH TIME ZONE;
    v_user_role TEXT;
BEGIN
    -- Vérifier que l'utilisateur est un constructeur
    SELECT p.role INTO v_user_role
    FROM profiles p
    WHERE p.id = auth.uid();

    IF v_user_role != 'manufacturer' THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Seuls les constructeurs peuvent utiliser des codes d''accès';
        RETURN;
    END IF;

    -- Récupérer le code d'accès
    SELECT
        mac.id,
        mac.laboratory_id,
        mac.expires_at,
        mac.used_by,
        mac.revoked
    INTO
        v_access_code_id,
        v_access_code_laboratory_id,
        v_access_code_expires_at,
        v_access_code_used_by,
        v_access_code_revoked
    FROM manufacturer_access_codes mac
    WHERE mac.code = UPPER(p_code)
    FOR UPDATE;

    -- Vérifier que le code existe
    IF v_access_code_id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code invalide';
        RETURN;
    END IF;

    -- Vérifier que le code n'est pas expiré
    IF v_access_code_expires_at < NOW() THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code expiré';
        RETURN;
    END IF;

    -- Vérifier que le code n'est pas révoqué
    IF v_access_code_revoked THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code révoqué';
        RETURN;
    END IF;

    -- Vérifier que le code n'a pas déjà été utilisé par quelqu'un d'autre
    IF v_access_code_used_by IS NOT NULL AND v_access_code_used_by != auth.uid() THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TIMESTAMP WITH TIME ZONE, 'Code déjà utilisé par un autre utilisateur';
        RETURN;
    END IF;

    -- Vérifier s'il existe déjà une session pour ce code et cet utilisateur
    SELECT mts.id, mts.expires_at
    INTO v_existing_session_id, v_existing_session_expires_at
    FROM manufacturer_temp_sessions mts
    WHERE mts.access_code_id = v_access_code_id
      AND mts.manufacturer_user_id = auth.uid()
    ORDER BY mts.created_at DESC
    LIMIT 1;

    -- Si une session existe déjà
    IF v_existing_session_id IS NOT NULL THEN
        -- Vérifier si elle est encore valide
        IF v_existing_session_expires_at > NOW() THEN
            -- Retourner la session existante (pas de réinitialisation du timer)
            SELECT l.name INTO v_lab_name
            FROM laboratories l
            WHERE l.id = v_access_code_laboratory_id;

            RETURN QUERY SELECT TRUE, v_existing_session_id, v_access_code_laboratory_id, v_lab_name, v_existing_session_expires_at, NULL::TEXT;
            RETURN;
        END IF;
        -- Si la session est expirée, on continue pour en créer une nouvelle
    END IF;

    -- Première utilisation du code ou session expirée
    -- Marquer le code comme utilisé si c'est la première fois
    IF v_access_code_used_by IS NULL THEN
        UPDATE manufacturer_access_codes mac
        SET used_by = auth.uid(), used_at = NOW(), updated_at = NOW()
        WHERE mac.id = v_access_code_id;
    END IF;

    -- Récupérer le nom du labo
    SELECT l.name INTO v_lab_name
    FROM laboratories l
    WHERE l.id = v_access_code_laboratory_id;

    -- Calculer l'expiration de la session (30 minutes)
    v_session_expires_at := NOW() + INTERVAL '30 minutes';

    -- Créer une nouvelle session temporaire
    INSERT INTO manufacturer_temp_sessions (
        access_code_id,
        manufacturer_user_id,
        laboratory_id,
        expires_at
    ) VALUES (
        v_access_code_id,
        auth.uid(),
        v_access_code_laboratory_id,
        v_session_expires_at
    )
    RETURNING id INTO v_session_id;

    -- Retourner le succès
    RETURN QUERY SELECT TRUE, v_session_id, v_access_code_laboratory_id, v_lab_name, v_session_expires_at, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
