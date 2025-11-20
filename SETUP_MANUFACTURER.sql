-- Script pour configurer le compte constructeur
-- Utilisateur: constructeur@cloudcode.com
-- ID: 21da84f8-5e17-46f8-ac9e-7c238beafc55

DO $$
DECLARE
    manufacturer_user_id UUID := '21da84f8-5e17-46f8-ac9e-7c238beafc55';
    manufacturer_company_id UUID;
BEGIN
    -- 1. Mettre à jour le profil pour le rôle manufacturer
    UPDATE profiles
    SET
        role = 'manufacturer',
        full_name = 'CloudCode Manufacturer'
    WHERE id = manufacturer_user_id;

    RAISE NOTICE 'Profil mis à jour pour user_id: %', manufacturer_user_id;

    -- 2. Créer ou récupérer l'entreprise constructeur
    INSERT INTO manufacturers (
        name,
        description,
        contact_email,
        contact_phone
    ) VALUES (
        'CloudCode Manufacturer',
        'Constructeur principal de la plateforme CloudCode',
        'constructeur@cloudcode.com',
        NULL
    )
    ON CONFLICT DO NOTHING
    RETURNING id INTO manufacturer_company_id;

    -- Si l'entreprise existe déjà, récupérer son ID
    IF manufacturer_company_id IS NULL THEN
        SELECT id INTO manufacturer_company_id
        FROM manufacturers
        WHERE contact_email = 'constructeur@cloudcode.com'
        LIMIT 1;
    END IF;

    RAISE NOTICE 'Entreprise constructeur ID: %', manufacturer_company_id;

    -- 3. Lier l'utilisateur à l'entreprise constructeur en tant qu'admin
    INSERT INTO user_manufacturers (
        user_id,
        manufacturer_id,
        is_admin
    ) VALUES (
        manufacturer_user_id,
        manufacturer_company_id,
        TRUE
    )
    ON CONFLICT (user_id, manufacturer_id) DO UPDATE
    SET is_admin = TRUE;

    RAISE NOTICE 'Utilisateur lié à l''entreprise constructeur';
    RAISE NOTICE 'Configuration terminée avec succès!';
END $$;
