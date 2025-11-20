-- Migration 007: Create device_claims table
-- Description: Table pour gérer les demandes d'appareils par les laboratoires

-- Table device_claims
CREATE TABLE IF NOT EXISTS device_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    serial_number TEXT NOT NULL,
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL REFERENCES profiles(id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES profiles(id),
    rejected_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_device_claims_laboratory ON device_claims(laboratory_id);
CREATE INDEX IF NOT EXISTS idx_device_claims_device ON device_claims(device_id);
CREATE INDEX IF NOT EXISTS idx_device_claims_serial ON device_claims(serial_number);
CREATE INDEX IF NOT EXISTS idx_device_claims_status ON device_claims(status);
CREATE INDEX IF NOT EXISTS idx_device_claims_requested_by ON device_claims(requested_by);

-- Activer RLS
ALTER TABLE device_claims ENABLE ROW LEVEL SECURITY;

-- Policy: Manufacturers peuvent voir les demandes pour leurs appareils
CREATE POLICY "Manufacturers can view claims for their devices" ON device_claims
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM devices d
            INNER JOIN user_manufacturers um ON um.manufacturer_id = d.manufacturer_id
            WHERE d.serial_number = device_claims.serial_number
            AND um.user_id = auth.uid()
        )
    );

-- Policy: Laboratory users peuvent créer des demandes
CREATE POLICY "Laboratory users can create claims" ON device_claims
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_laboratories ul
            WHERE ul.laboratory_id = device_claims.laboratory_id
            AND ul.user_id = auth.uid()
        )
    );

-- Policy: Laboratory users peuvent voir leurs propres demandes
CREATE POLICY "Laboratory users can view their claims" ON device_claims
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories ul
            WHERE ul.laboratory_id = device_claims.laboratory_id
            AND ul.user_id = auth.uid()
        )
    );

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_device_claims_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_device_claims_updated_at_trigger
    BEFORE UPDATE ON device_claims
    FOR EACH ROW
    EXECUTE FUNCTION update_device_claims_updated_at();

-- Fonction RPC: approve_device_claim
CREATE OR REPLACE FUNCTION approve_device_claim(p_claim_id UUID)
RETURNS TABLE (
    success BOOLEAN,
    error_message TEXT
) AS $$
DECLARE
    v_claim RECORD;
BEGIN
    -- Récupérer la demande
    SELECT * INTO v_claim
    FROM device_claims
    WHERE id = p_claim_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'Demande introuvable'::TEXT;
        RETURN;
    END IF;

    -- Vérifier qu'elle est en attente
    IF v_claim.status != 'pending' THEN
        RETURN QUERY SELECT FALSE, 'Cette demande a déjà été traitée'::TEXT;
        RETURN;
    END IF;

    -- Mettre à jour l'appareil
    UPDATE devices
    SET laboratory_id = v_claim.laboratory_id
    WHERE serial_number = v_claim.serial_number;

    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'Appareil introuvable'::TEXT;
        RETURN;
    END IF;

    -- Mettre à jour la demande
    UPDATE device_claims
    SET
        status = 'approved',
        approved_at = NOW(),
        approved_by = auth.uid()
    WHERE id = p_claim_id;

    RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction RPC: reject_device_claim
CREATE OR REPLACE FUNCTION reject_device_claim(
    p_claim_id UUID,
    p_reason TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error_message TEXT
) AS $$
BEGIN
    -- Mettre à jour la demande
    UPDATE device_claims
    SET
        status = 'rejected',
        rejection_reason = p_reason,
        rejected_at = NOW()
    WHERE id = p_claim_id
    AND status = 'pending';

    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'Demande introuvable ou déjà traitée'::TEXT;
        RETURN;
    END IF;

    RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
