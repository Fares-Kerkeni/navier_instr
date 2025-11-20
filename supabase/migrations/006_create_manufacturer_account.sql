-- Créer le compte constructeur unique
-- Email: constructeur@cloudcode.com
-- Mot de passe: Constructeur2024!

-- Note: Ce script doit être exécuté après que Supabase Auth soit configuré
-- Le mot de passe sera hashé automatiquement par Supabase

DO $$
DECLARE
    manufacturer_user_id UUID;
    manufacturer_email TEXT := 'constructeur@cloudcode.com';
BEGIN
    -- Vérifier si le compte existe déjà
    SELECT id INTO manufacturer_user_id
    FROM auth.users
    WHERE email = manufacturer_email;

    -- Si le compte n'existe pas, le créer
    IF manufacturer_user_id IS NULL THEN
        -- Créer l'utilisateur dans auth.users
        -- Note: Vous devrez créer ce compte manuellement via Supabase Dashboard
        -- ou via l'API Supabase Auth car les migrations SQL ne peuvent pas
        -- directement créer des utilisateurs avec des mots de passe hashés

        -- Pour l'instant, nous créons juste un placeholder
        -- Vous devrez créer le compte via:
        -- 1. Supabase Dashboard > Authentication > Users > Add User
        -- 2. Email: constructeur@cloudcode.com
        -- 3. Password: Constructeur2024!

        RAISE NOTICE 'Veuillez créer manuellement le compte constructeur via Supabase Dashboard:';
        RAISE NOTICE 'Email: constructeur@cloudcode.com';
        RAISE NOTICE 'Password: Constructeur2024!';
    ELSE
        -- Si l'utilisateur existe, mettre à jour son profil
        UPDATE profiles
        SET
            role = 'manufacturer',
            full_name = 'CloudCode Manufacturer'
        WHERE id = manufacturer_user_id;

        -- Créer ou mettre à jour l'entrée manufacturer
        INSERT INTO manufacturers (
            user_id,
            company_name,
            contact_email,
            description,
            is_verified
        ) VALUES (
            manufacturer_user_id,
            'CloudCode Manufacturer',
            'constructeur@cloudcode.com',
            'Constructeur principal de la plateforme CloudCode',
            TRUE
        )
        ON CONFLICT (user_id)
        DO UPDATE SET
            company_name = EXCLUDED.company_name,
            contact_email = EXCLUDED.contact_email,
            description = EXCLUDED.description,
            is_verified = EXCLUDED.is_verified;

        RAISE NOTICE 'Profil constructeur mis à jour pour: %', manufacturer_email;
    END IF;
END $$;

-- Fonction helper pour vérifier si un utilisateur est le constructeur principal
CREATE OR REPLACE FUNCTION is_main_manufacturer(user_email TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN user_email = 'constructeur@cloudcode.com';
END;
$$ LANGUAGE plpgsql IMMUTABLE;
