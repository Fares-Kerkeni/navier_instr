-- Corrections pour aligner le schéma avec l'implémentation
-- À exécuter dans Supabase SQL Editor

-- 1. Ajouter les colonnes manquantes à la table devices
ALTER TABLE devices
ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS battery_level INTEGER,
ADD COLUMN IF NOT EXISTS configuration JSONB DEFAULT '{}'::jsonb;

-- 2. Modifier la contrainte de manufacturer_id pour pointer vers profiles au lieu de manufacturers
-- (car dans notre implémentation, le constructeur est un user avec role='manufacturer')
ALTER TABLE devices DROP CONSTRAINT IF EXISTS devices_manufacturer_id_fkey;
ALTER TABLE devices
ADD CONSTRAINT devices_manufacturer_id_fkey
FOREIGN KEY (manufacturer_id) REFERENCES profiles(id) ON DELETE SET NULL;

-- 3. Créer la table device_claims pour les demandes d'appareils
CREATE TABLE IF NOT EXISTS device_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial_number VARCHAR(255) NOT NULL,
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_device_claims_status ON device_claims(status);
CREATE INDEX IF NOT EXISTS idx_device_claims_device_id ON device_claims(device_id);
CREATE INDEX IF NOT EXISTS idx_device_claims_laboratory_id ON device_claims(laboratory_id);
CREATE INDEX IF NOT EXISTS idx_device_claims_serial_number ON device_claims(serial_number);
CREATE INDEX IF NOT EXISTS idx_devices_laboratory_id ON devices(laboratory_id);
CREATE INDEX IF NOT EXISTS idx_devices_manufacturer_id ON devices(manufacturer_id);
CREATE INDEX IF NOT EXISTS idx_devices_serial_number ON devices(serial_number);

-- RLS Policies pour device_claims
ALTER TABLE device_claims ENABLE ROW LEVEL SECURITY;

-- Les admins de laboratoire peuvent créer des demandes
DROP POLICY IF EXISTS "Lab admins can create device claims" ON device_claims;
CREATE POLICY "Lab admins can create device claims"
ON device_claims
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_laboratories
    WHERE user_laboratories.user_id = auth.uid()
      AND user_laboratories.laboratory_id = device_claims.laboratory_id
      AND user_laboratories.is_admin = true
  )
);

-- Les admins de laboratoire peuvent voir leurs demandes
DROP POLICY IF EXISTS "Lab admins can view their claims" ON device_claims;
CREATE POLICY "Lab admins can view their claims"
ON device_claims
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_laboratories
    WHERE user_laboratories.user_id = auth.uid()
      AND user_laboratories.laboratory_id = device_claims.laboratory_id
  )
);

-- Les constructeurs peuvent voir les demandes pour leurs appareils
DROP POLICY IF EXISTS "Manufacturers can view claims for their devices" ON device_claims;
CREATE POLICY "Manufacturers can view claims for their devices"
ON device_claims
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM devices
    WHERE devices.id = device_claims.device_id
      AND devices.manufacturer_id = auth.uid()
  )
);

-- Les constructeurs peuvent mettre à jour les demandes
DROP POLICY IF EXISTS "Manufacturers can update claims for their devices" ON device_claims;
CREATE POLICY "Manufacturers can update claims for their devices"
ON device_claims
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM devices
    WHERE devices.id = device_claims.device_id
      AND devices.manufacturer_id = auth.uid()
  )
);

-- 4. Fonction pour créer une demande d'appareil
CREATE OR REPLACE FUNCTION request_device_claim(
    p_serial_number VARCHAR(255),
    p_laboratory_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    claim_id UUID,
    device_id UUID,
    error_message TEXT
) AS $$
DECLARE
    v_device_id UUID;
    v_device_manufacturer_id UUID;
    v_device_laboratory_id UUID;
    v_claim_id UUID;
    v_existing_claim_id UUID;
BEGIN
    -- Vérifier que l'utilisateur est admin du laboratoire
    IF NOT EXISTS (
        SELECT 1 FROM user_laboratories
        WHERE user_id = auth.uid()
          AND laboratory_id = p_laboratory_id
          AND is_admin = true
    ) THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Vous devez être administrateur du laboratoire'::TEXT;
        RETURN;
    END IF;

    -- Chercher l'appareil par numéro de série
    SELECT id, manufacturer_id, laboratory_id
    INTO v_device_id, v_device_manufacturer_id, v_device_laboratory_id
    FROM devices
    WHERE serial_number = UPPER(p_serial_number);

    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Appareil introuvable'::TEXT;
        RETURN;
    END IF;

    IF v_device_laboratory_id IS NOT NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, v_device_id, 'Appareil déjà assigné'::TEXT;
        RETURN;
    END IF;

    -- Vérifier qu'il n'y a pas déjà une demande en attente
    SELECT id INTO v_existing_claim_id
    FROM device_claims
    WHERE device_id = v_device_id
      AND laboratory_id = p_laboratory_id
      AND status = 'pending';

    IF v_existing_claim_id IS NOT NULL THEN
        RETURN QUERY SELECT FALSE, v_existing_claim_id, v_device_id, 'Demande déjà en attente'::TEXT;
        RETURN;
    END IF;

    -- Créer la demande
    INSERT INTO device_claims (
        serial_number,
        device_id,
        laboratory_id,
        requested_by,
        status
    ) VALUES (
        UPPER(p_serial_number),
        v_device_id,
        p_laboratory_id,
        auth.uid(),
        'pending'
    )
    RETURNING id INTO v_claim_id;

    RETURN QUERY SELECT TRUE, v_claim_id, v_device_id, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Fonction pour approuver une demande
CREATE OR REPLACE FUNCTION approve_device_claim(
    p_claim_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    error_message TEXT
) AS $$
DECLARE
    v_device_id UUID;
    v_laboratory_id UUID;
    v_manufacturer_id UUID;
    v_claim_status VARCHAR(50);
BEGIN
    -- Récupérer les infos de la demande
    SELECT dc.device_id, dc.laboratory_id, dc.status, d.manufacturer_id
    INTO v_device_id, v_laboratory_id, v_claim_status, v_manufacturer_id
    FROM device_claims dc
    JOIN devices d ON d.id = dc.device_id
    WHERE dc.id = p_claim_id;

    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Demande introuvable'::TEXT;
        RETURN;
    END IF;

    IF v_manufacturer_id != auth.uid() THEN
        RETURN QUERY SELECT FALSE, 'Non autorisé'::TEXT;
        RETURN;
    END IF;

    IF v_claim_status != 'pending' THEN
        RETURN QUERY SELECT FALSE, 'Demande déjà traitée'::TEXT;
        RETURN;
    END IF;

    -- Assigner l'appareil au laboratoire
    UPDATE devices
    SET laboratory_id = v_laboratory_id,
        updated_at = NOW()
    WHERE id = v_device_id;

    -- Marquer la demande comme approuvée
    UPDATE device_claims
    SET status = 'approved',
        reviewed_by = auth.uid(),
        reviewed_at = NOW(),
        updated_at = NOW()
    WHERE id = p_claim_id;

    -- Rejeter toutes les autres demandes en attente pour cet appareil
    UPDATE device_claims
    SET status = 'rejected',
        rejection_reason = 'Appareil déjà assigné à un autre laboratoire',
        reviewed_by = auth.uid(),
        reviewed_at = NOW(),
        updated_at = NOW()
    WHERE device_id = v_device_id
      AND id != p_claim_id
      AND status = 'pending';

    RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Fonction pour rejeter une demande
CREATE OR REPLACE FUNCTION reject_device_claim(
    p_claim_id UUID,
    p_reason TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error_message TEXT
) AS $$
DECLARE
    v_device_id UUID;
    v_manufacturer_id UUID;
    v_claim_status VARCHAR(50);
BEGIN
    SELECT dc.device_id, dc.status, d.manufacturer_id
    INTO v_device_id, v_claim_status, v_manufacturer_id
    FROM device_claims dc
    JOIN devices d ON d.id = dc.device_id
    WHERE dc.id = p_claim_id;

    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Demande introuvable'::TEXT;
        RETURN;
    END IF;

    IF v_manufacturer_id != auth.uid() THEN
        RETURN QUERY SELECT FALSE, 'Non autorisé'::TEXT;
        RETURN;
    END IF;

    IF v_claim_status != 'pending' THEN
        RETURN QUERY SELECT FALSE, 'Demande déjà traitée'::TEXT;
        RETURN;
    END IF;

    UPDATE device_claims
    SET status = 'rejected',
        rejection_reason = p_reason,
        reviewed_by = auth.uid(),
        reviewed_at = NOW(),
        updated_at = NOW()
    WHERE id = p_claim_id;

    RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Fonction pour vérifier une session temporaire de constructeur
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
    v_session RECORD;
BEGIN
    SELECT
        mts.id,
        mts.laboratory_id,
        mts.expires_at,
        mts.manufacturer_user_id,
        mts.is_active
    INTO v_session
    FROM manufacturer_temp_sessions mts
    WHERE mts.id = p_session_id;

    IF v_session.id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TIMESTAMP WITH TIME ZONE, 0;
        RETURN;
    END IF;

    IF v_session.manufacturer_user_id != auth.uid() THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TIMESTAMP WITH TIME ZONE, 0;
        RETURN;
    END IF;

    IF v_session.expires_at < NOW() THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TIMESTAMP WITH TIME ZONE, 0;
        RETURN;
    END IF;

    IF NOT v_session.is_active THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TIMESTAMP WITH TIME ZONE, 0;
        RETURN;
    END IF;

    RETURN QUERY SELECT
        TRUE,
        v_session.laboratory_id,
        v_session.expires_at,
        EXTRACT(EPOCH FROM (v_session.expires_at - NOW())) / 60;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. RLS Policy pour permettre aux constructeurs avec session valide de lire les laboratoires
DROP POLICY IF EXISTS "Manufacturers with valid session can read laboratories" ON laboratories;
CREATE POLICY "Manufacturers with valid session can read laboratories"
ON laboratories
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM manufacturer_temp_sessions mts
    WHERE mts.laboratory_id = laboratories.id
      AND mts.manufacturer_user_id = auth.uid()
      AND mts.expires_at > NOW()
      AND mts.is_active = true
  )
);

-- 9. RLS Policy pour les devices - les constructeurs peuvent voir tous leurs appareils
DROP POLICY IF EXISTS "Manufacturers can view their devices" ON devices;
CREATE POLICY "Manufacturers can view their devices"
ON devices
FOR SELECT
TO authenticated
USING (
  manufacturer_id = auth.uid()
  OR
  EXISTS (
    SELECT 1 FROM user_laboratories
    WHERE user_laboratories.user_id = auth.uid()
      AND user_laboratories.laboratory_id = devices.laboratory_id
  )
  OR
  EXISTS (
    SELECT 1 FROM manufacturer_temp_sessions mts
    WHERE mts.laboratory_id = devices.laboratory_id
      AND mts.manufacturer_user_id = auth.uid()
      AND mts.expires_at > NOW()
      AND mts.is_active = true
  )
);

-- 10. RLS Policy pour les devices - les constructeurs peuvent insérer des appareils
DROP POLICY IF EXISTS "Manufacturers can insert devices" ON devices;
CREATE POLICY "Manufacturers can insert devices"
ON devices
FOR INSERT
TO authenticated
WITH CHECK (
  manufacturer_id = auth.uid()
);

-- 11. RLS Policy pour les devices - les constructeurs peuvent modifier leurs appareils
DROP POLICY IF EXISTS "Manufacturers can update their devices" ON devices;
CREATE POLICY "Manufacturers can update their devices"
ON devices
FOR UPDATE
TO authenticated
USING (
  manufacturer_id = auth.uid()
);

-- Vérifier la structure finale
SELECT
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name IN ('devices', 'device_claims')
ORDER BY table_name, ordinal_position;
