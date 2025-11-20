-- Correction du problème "record has no field revoked"
-- À exécuter dans Supabase SQL Editor

-- Supprimer et recréer la fonction use_manufacturer_access_code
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

    -- Récupérer le code d'accès (stocker les champs individuellement)
    SELECT id, laboratory_id, expires_at, used_by, revoked
    INTO v_access_code_id, v_access_code_laboratory_id, v_access_code_expires_at, v_access_code_used_by, v_access_code_revoked
    FROM manufacturer_access_codes
    WHERE manufacturer_access_codes.code = UPPER(p_code)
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

    -- Marquer le code comme utilisé si première utilisation
    IF v_access_code_used_by IS NULL THEN
        UPDATE manufacturer_access_codes
        SET used_by = auth.uid(), used_at = NOW(), updated_at = NOW()
        WHERE id = v_access_code_id;
    END IF;

    -- Récupérer le nom du labo
    SELECT name INTO v_lab_name FROM laboratories WHERE id = v_access_code_laboratory_id;

    -- Calculer l'expiration de la session (30 minutes)
    v_session_expires_at := NOW() + INTERVAL '30 minutes';

    -- Créer une session temporaire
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

    RETURN QUERY SELECT TRUE, v_session_id, v_access_code_laboratory_id, v_lab_name, v_session_expires_at, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
