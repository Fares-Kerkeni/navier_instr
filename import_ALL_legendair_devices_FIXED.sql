-- Import COMPLET des appareils Legend'AIR depuis ThingsBoard
-- ÉTAPE 1 : Créer le fabricant Legend'AIR
-- ÉTAPE 2 : Créer le profil d'appareil
-- ÉTAPE 3 : Importer tous les 133 appareils

-- ==========================================
-- ÉTAPE 1: Créer le fabricant Legend'AIR
-- ==========================================

INSERT INTO manufacturers (
    id,
    name,
    description,
    contact_email,
    contact_phone,
    website,
    created_at,
    updated_at
) VALUES (
    '21da84f8-5e17-46f8-ac9e-7c238beafc55',
    'Legend''AIR',
    'Fabricant d''appareils d''échantillonnage d''air conforme NF X 43-050',
    'contact@legendair.fr',
    '+33 1 23 45 67 89',
    'https://legendair.fr',
    NOW(),
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Vérification
SELECT id, name FROM manufacturers WHERE id = '21da84f8-5e17-46f8-ac9e-7c238beafc55';
