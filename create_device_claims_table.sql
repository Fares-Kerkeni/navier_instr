-- Création de la table pour les demandes d'appareils
-- À exécuter dans Supabase SQL Editor

CREATE TABLE IF NOT EXISTS device_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Informations de la demande
    serial_number VARCHAR(255) NOT NULL,
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,

    -- Laboratoire qui demande
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

    -- Statut de la demande
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),

    -- Validation par le constructeur
    reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Contraintes
    CONSTRAINT unique_pending_claim UNIQUE (device_id, laboratory_id, status)
);

-- Index pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_device_claims_status ON device_claims(status);
CREATE INDEX IF NOT EXISTS idx_device_claims_device_id ON device_claims(device_id);
CREATE INDEX IF NOT EXISTS idx_device_claims_laboratory_id ON device_claims(laboratory_id);
CREATE INDEX IF NOT EXISTS idx_device_claims_serial_number ON device_claims(serial_number);

-- RLS Policies
ALTER TABLE device_claims ENABLE ROW LEVEL SECURITY;

-- Les admins de laboratoire peuvent créer des demandes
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

-- Les constructeurs peuvent mettre à jour les demandes (approuver/rejeter)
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

-- Fonction pour créer une demande d'appareil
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
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Vous devez être administrateur du laboratoire pour demander un appareil';
        RETURN;
    END IF;

    -- Chercher l'appareil par numéro de série
    SELECT id, manufacturer_id, laboratory_id
    INTO v_device_id, v_device_manufacturer_id, v_device_laboratory_id
    FROM devices
    WHERE serial_number = UPPER(p_serial_number);

    -- Vérifier que l'appareil existe
    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Appareil introuvable avec ce numéro de série';
        RETURN;
    END IF;

    -- Vérifier que l'appareil n'est pas déjà assigné
    IF v_device_laboratory_id IS NOT NULL THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, v_device_id, 'Cet appareil est déjà assigné à un laboratoire';
        RETURN;
    END IF;

    -- Vérifier qu'il n'y a pas déjà une demande en attente
    SELECT id INTO v_existing_claim_id
    FROM device_claims
    WHERE device_id = v_device_id
      AND laboratory_id = p_laboratory_id
      AND status = 'pending';

    IF v_existing_claim_id IS NOT NULL THEN
        RETURN QUERY SELECT FALSE, v_existing_claim_id, v_device_id, 'Une demande est déjà en attente pour cet appareil';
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

-- Fonction pour approuver une demande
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

    -- Vérifier que la demande existe
    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Demande introuvable';
        RETURN;
    END IF;

    -- Vérifier que l'utilisateur est le constructeur de l'appareil
    IF v_manufacturer_id != auth.uid() THEN
        RETURN QUERY SELECT FALSE, 'Seul le constructeur peut approuver cette demande';
        RETURN;
    END IF;

    -- Vérifier que la demande est en attente
    IF v_claim_status != 'pending' THEN
        RETURN QUERY SELECT FALSE, 'Cette demande a déjà été traitée';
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

-- Fonction pour rejeter une demande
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
    -- Récupérer les infos de la demande
    SELECT dc.device_id, dc.status, d.manufacturer_id
    INTO v_device_id, v_claim_status, v_manufacturer_id
    FROM device_claims dc
    JOIN devices d ON d.id = dc.device_id
    WHERE dc.id = p_claim_id;

    -- Vérifier que la demande existe
    IF v_device_id IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Demande introuvable';
        RETURN;
    END IF;

    -- Vérifier que l'utilisateur est le constructeur de l'appareil
    IF v_manufacturer_id != auth.uid() THEN
        RETURN QUERY SELECT FALSE, 'Seul le constructeur peut rejeter cette demande';
        RETURN;
    END IF;

    -- Vérifier que la demande est en attente
    IF v_claim_status != 'pending' THEN
        RETURN QUERY SELECT FALSE, 'Cette demande a déjà été traitée';
        RETURN;
    END IF;

    -- Marquer la demande comme rejetée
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
