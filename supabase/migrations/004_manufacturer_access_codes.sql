-- Table des codes d'accès temporaires pour les constructeurs
-- Permet aux admins de laboratoire de donner un accès temporaire (30 min) aux constructeurs
CREATE TABLE IF NOT EXISTS manufacturer_access_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    code TEXT UNIQUE NOT NULL,
    created_by UUID NOT NULL REFERENCES profiles(id),
    manufacturer_id UUID REFERENCES profiles(id), -- NULL jusqu'à utilisation
    is_active BOOLEAN DEFAULT TRUE,
    used_at TIMESTAMPTZ, -- Quand le code a été utilisé
    expires_at TIMESTAMPTZ NOT NULL, -- Toujours 30 minutes après création
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour recherche rapide par code
CREATE INDEX idx_manufacturer_access_codes_code ON manufacturer_access_codes(code) WHERE is_active = TRUE;
CREATE INDEX idx_manufacturer_access_codes_lab ON manufacturer_access_codes(laboratory_id);
CREATE INDEX idx_manufacturer_access_codes_manufacturer ON manufacturer_access_codes(manufacturer_id) WHERE manufacturer_id IS NOT NULL;

-- Trigger pour updated_at
CREATE TRIGGER update_manufacturer_access_codes_updated_at
    BEFORE UPDATE ON manufacturer_access_codes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- RLS pour manufacturer_access_codes
ALTER TABLE manufacturer_access_codes ENABLE ROW LEVEL SECURITY;

-- Les admins du labo peuvent créer et gérer les codes d'accès
CREATE POLICY "Lab admins can manage access codes" ON manufacturer_access_codes
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = manufacturer_access_codes.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Les constructeurs peuvent lire les codes actifs pour validation
CREATE POLICY "Manufacturers can read active codes" ON manufacturer_access_codes
    FOR SELECT USING (
        is_active = TRUE
        AND expires_at > NOW()
        AND (manufacturer_id IS NULL OR manufacturer_id = auth.uid())
    );

-- Les constructeurs peuvent mettre à jour le code qu'ils utilisent (marquer comme utilisé)
CREATE POLICY "Manufacturers can update their code" ON manufacturer_access_codes
    FOR UPDATE USING (
        is_active = TRUE
        AND expires_at > NOW()
        AND (manufacturer_id IS NULL OR manufacturer_id = auth.uid())
    );

-- Fonction pour générer un code d'accès temporaire (30 minutes)
CREATE OR REPLACE FUNCTION generate_manufacturer_access_code(
    lab_id UUID,
    creator_id UUID
)
RETURNS TABLE (
    code TEXT,
    expires_at TIMESTAMPTZ
) AS $$
DECLARE
    new_code TEXT;
    expiry TIMESTAMPTZ;
BEGIN
    -- Générer un code unique de 8 caractères
    LOOP
        new_code := generate_invite_code(); -- Réutilise la fonction existante
        EXIT WHEN NOT EXISTS (
            SELECT 1 FROM manufacturer_access_codes
            WHERE manufacturer_access_codes.code = new_code
        );
    END LOOP;

    -- Calculer l'expiration (30 minutes)
    expiry := NOW() + INTERVAL '30 minutes';

    -- Insérer le code
    INSERT INTO manufacturer_access_codes (
        laboratory_id,
        code,
        created_by,
        expires_at
    ) VALUES (
        lab_id,
        new_code,
        creator_id,
        expiry
    );

    RETURN QUERY SELECT new_code, expiry;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour utiliser un code d'accès (marquer comme utilisé)
CREATE OR REPLACE FUNCTION use_manufacturer_access_code(
    access_code TEXT,
    manufacturer_user_id UUID
)
RETURNS TABLE (
    laboratory_id UUID,
    laboratory_name TEXT,
    expires_at TIMESTAMPTZ,
    success BOOLEAN
) AS $$
DECLARE
    code_record RECORD;
BEGIN
    -- Vérifier que le code existe et est valide
    SELECT
        mac.id,
        mac.laboratory_id,
        mac.expires_at,
        mac.is_active,
        mac.manufacturer_id,
        l.name as lab_name
    INTO code_record
    FROM manufacturer_access_codes mac
    JOIN laboratories l ON l.id = mac.laboratory_id
    WHERE mac.code = access_code
    AND mac.is_active = TRUE
    AND mac.expires_at > NOW();

    -- Code invalide ou expiré
    IF NOT FOUND THEN
        RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TIMESTAMPTZ, FALSE;
        RETURN;
    END IF;

    -- Code déjà utilisé par quelqu'un d'autre
    IF code_record.manufacturer_id IS NOT NULL AND code_record.manufacturer_id != manufacturer_user_id THEN
        RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TIMESTAMPTZ, FALSE;
        RETURN;
    END IF;

    -- Marquer le code comme utilisé
    UPDATE manufacturer_access_codes
    SET
        manufacturer_id = manufacturer_user_id,
        used_at = NOW()
    WHERE id = code_record.id;

    -- Retourner les infos du laboratoire
    RETURN QUERY SELECT
        code_record.laboratory_id,
        code_record.lab_name,
        code_record.expires_at,
        TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si un constructeur a un accès actif à un laboratoire
CREATE OR REPLACE FUNCTION check_manufacturer_access(
    manufacturer_user_id UUID,
    lab_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM manufacturer_access_codes
        WHERE manufacturer_id = manufacturer_user_id
        AND laboratory_id = lab_id
        AND is_active = TRUE
        AND expires_at > NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour désactiver automatiquement les codes expirés
CREATE OR REPLACE FUNCTION deactivate_expired_manufacturer_codes()
RETURNS void AS $$
BEGIN
    UPDATE manufacturer_access_codes
    SET is_active = FALSE
    WHERE is_active = TRUE
    AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;
