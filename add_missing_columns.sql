-- Ajouter les colonnes manquantes à la table manufacturer_access_codes
-- À exécuter dans Supabase SQL Editor

-- Vérifier et ajouter la colonne used_by si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'manufacturer_access_codes'
        AND column_name = 'used_by'
    ) THEN
        ALTER TABLE manufacturer_access_codes
        ADD COLUMN used_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Vérifier et ajouter la colonne used_at si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'manufacturer_access_codes'
        AND column_name = 'used_at'
    ) THEN
        ALTER TABLE manufacturer_access_codes
        ADD COLUMN used_at TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- Vérifier et ajouter la colonne revoked si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'manufacturer_access_codes'
        AND column_name = 'revoked'
    ) THEN
        ALTER TABLE manufacturer_access_codes
        ADD COLUMN revoked BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- Vérifier et ajouter la colonne revoked_at si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'manufacturer_access_codes'
        AND column_name = 'revoked_at'
    ) THEN
        ALTER TABLE manufacturer_access_codes
        ADD COLUMN revoked_at TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- Vérifier et ajouter la colonne revoked_by si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'manufacturer_access_codes'
        AND column_name = 'revoked_by'
    ) THEN
        ALTER TABLE manufacturer_access_codes
        ADD COLUMN revoked_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Vérifier la structure finale
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'manufacturer_access_codes'
ORDER BY ordinal_position;
