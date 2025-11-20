-- Table des codes d'invitation pour les laboratoires
CREATE TABLE IF NOT EXISTS laboratory_invites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    code TEXT UNIQUE NOT NULL,
    created_by UUID REFERENCES profiles(id),
    is_active BOOLEAN DEFAULT TRUE,
    uses INTEGER DEFAULT 0,
    max_uses INTEGER DEFAULT NULL, -- NULL = illimité
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour recherche rapide par code
CREATE INDEX idx_laboratory_invites_code ON laboratory_invites(code) WHERE is_active = TRUE;
CREATE INDEX idx_laboratory_invites_lab ON laboratory_invites(laboratory_id);

-- Trigger pour updated_at
CREATE TRIGGER update_laboratory_invites_updated_at
    BEFORE UPDATE ON laboratory_invites
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- RLS pour laboratory_invites
ALTER TABLE laboratory_invites ENABLE ROW LEVEL SECURITY;

-- Les admins du labo peuvent gérer les invitations
CREATE POLICY "Lab admins can manage invites" ON laboratory_invites
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratory_invites.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Tout le monde peut lire les codes actifs (pour validation lors de l'inscription)
CREATE POLICY "Anyone can read active codes" ON laboratory_invites
    FOR SELECT USING (is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW()));

-- Fonction pour générer un code aléatoire
CREATE OR REPLACE FUNCTION generate_invite_code()
RETURNS TEXT AS $$
DECLARE
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    result TEXT := '';
    i INTEGER;
BEGIN
    FOR i IN 1..8 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour désactiver automatiquement les codes expirés
CREATE OR REPLACE FUNCTION deactivate_expired_invites()
RETURNS void AS $$
BEGIN
    UPDATE laboratory_invites
    SET is_active = FALSE
    WHERE is_active = TRUE
    AND expires_at IS NOT NULL
    AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;
