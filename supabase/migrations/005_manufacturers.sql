-- Table des constructeurs
CREATE TABLE IF NOT EXISTS manufacturers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT,
    address TEXT,
    description TEXT,
    website TEXT,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_manufacturers_user_id ON manufacturers(user_id);
CREATE INDEX idx_manufacturers_verified ON manufacturers(is_verified);

-- Trigger pour updated_at
CREATE TRIGGER update_manufacturers_updated_at
    BEFORE UPDATE ON manufacturers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- RLS pour manufacturers
ALTER TABLE manufacturers ENABLE ROW LEVEL SECURITY;

-- Les utilisateurs peuvent voir leur propre profil constructeur
CREATE POLICY "Users can view own manufacturer profile" ON manufacturers
    FOR SELECT USING (user_id = auth.uid());

-- Les utilisateurs peuvent créer leur profil constructeur
CREATE POLICY "Users can create manufacturer profile" ON manufacturers
    FOR INSERT WITH CHECK (user_id = auth.uid());

-- Les utilisateurs peuvent mettre à jour leur propre profil
CREATE POLICY "Users can update own manufacturer profile" ON manufacturers
    FOR UPDATE USING (user_id = auth.uid());

-- Ajouter une colonne manufacturer_id à la table devices
ALTER TABLE devices ADD COLUMN IF NOT EXISTS manufacturer_id UUID REFERENCES manufacturers(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_devices_manufacturer_id ON devices(manufacturer_id);
