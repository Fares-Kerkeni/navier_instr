-- ============================================
-- SOLUTION FINALE: Fonction pour créer un labo
-- Cette fonction contourne le problème RLS en utilisant SECURITY DEFINER
-- ============================================

-- ÉTAPE 1: Supprimer les anciennes politiques
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname, tablename
        FROM pg_policies
        WHERE schemaname = 'public'
        AND tablename IN ('laboratories', 'user_laboratories', 'laboratory_invites', 'devices', 'measurements', 'profiles', 'manufacturers')
    ) LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I', r.policyname, r.tablename);
    END LOOP;
END $$;

-- ÉTAPE 2: Supprimer les anciennes fonctions
DROP FUNCTION IF EXISTS is_lab_admin(UUID, UUID);
DROP FUNCTION IF EXISTS is_lab_member(UUID, UUID);
DROP FUNCTION IF EXISTS is_manufacturer(UUID);
DROP FUNCTION IF EXISTS get_user_lab_ids(UUID);
DROP FUNCTION IF EXISTS create_laboratory_with_admin(TEXT, TEXT, TEXT, TEXT);

-- ÉTAPE 3: Créer les fonctions helper

CREATE OR REPLACE FUNCTION is_lab_admin(lab_id UUID, usr_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_laboratories ul
        WHERE ul.laboratory_id = lab_id
        AND ul.user_id = usr_id
        AND ul.is_admin = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_lab_member(lab_id UUID, usr_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_laboratories ul
        WHERE ul.laboratory_id = lab_id
        AND ul.user_id = usr_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_manufacturer(usr_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = usr_id
        AND p.role = 'manufacturer'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_user_lab_ids(usr_id UUID)
RETURNS TABLE(laboratory_id UUID) AS $$
BEGIN
    RETURN QUERY
    SELECT ul.laboratory_id
    FROM user_laboratories ul
    WHERE ul.user_id = usr_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ÉTAPE 4: Fonction pour créer un laboratoire (CONTOURNE RLS!)
CREATE OR REPLACE FUNCTION create_laboratory_with_admin(
    usr_id UUID,
    lab_name TEXT,
    lab_description TEXT,
    contact_email TEXT
)
RETURNS TABLE(
    laboratory_id UUID,
    laboratory_name TEXT,
    invite_code TEXT
) AS $$
DECLARE
    new_lab_id UUID;
    new_code TEXT;
BEGIN
    -- Insérer le laboratoire
    INSERT INTO laboratories (name, description, contact_email)
    VALUES (lab_name, lab_description, contact_email)
    RETURNING id INTO new_lab_id;

    -- Générer un code d'invitation
    new_code := upper(substring(md5(random()::text || new_lab_id::text) from 1 for 8));

    -- Créer le code d'invitation
    INSERT INTO laboratory_invites (laboratory_id, code, created_by, is_active, expires_at)
    VALUES (new_lab_id, new_code, usr_id, true, now() + interval '1 year');

    -- Associer l'utilisateur comme admin
    INSERT INTO user_laboratories (user_id, laboratory_id, is_admin)
    VALUES (usr_id, new_lab_id, true);

    -- Retourner les infos
    RETURN QUERY
    SELECT new_lab_id, lab_name, new_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ÉTAPE 5: Créer les politiques RLS SÉCURISÉES

-- profiles
CREATE POLICY "profiles_select_all"
ON profiles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "profiles_update_own"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- laboratories
CREATE POLICY "laboratories_select_member"
ON laboratories FOR SELECT
TO authenticated
USING (
    id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
);

CREATE POLICY "laboratories_update_admin"
ON laboratories FOR UPDATE
TO authenticated
USING (is_lab_admin(id, auth.uid()))
WITH CHECK (is_lab_admin(id, auth.uid()));

CREATE POLICY "laboratories_delete_admin"
ON laboratories FOR DELETE
TO authenticated
USING (is_lab_admin(id, auth.uid()));

-- user_laboratories
CREATE POLICY "user_laboratories_insert_self"
ON user_laboratories FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "user_laboratories_select_member"
ON user_laboratories FOR SELECT
TO authenticated
USING (
    laboratory_id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
);

CREATE POLICY "user_laboratories_update_admin"
ON user_laboratories FOR UPDATE
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()))
WITH CHECK (is_lab_admin(laboratory_id, auth.uid()));

CREATE POLICY "user_laboratories_delete_admin"
ON user_laboratories FOR DELETE
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()));

-- laboratory_invites
CREATE POLICY "laboratory_invites_select_active"
ON laboratory_invites FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "laboratory_invites_select_admin"
ON laboratory_invites FOR SELECT
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()));

CREATE POLICY "laboratory_invites_update_admin"
ON laboratory_invites FOR UPDATE
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()))
WITH CHECK (is_lab_admin(laboratory_id, auth.uid()));

-- manufacturers
CREATE POLICY "manufacturers_insert_own"
ON manufacturers FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

CREATE POLICY "manufacturers_select_all"
ON manufacturers FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "manufacturers_update_own"
ON manufacturers FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- devices
CREATE POLICY "devices_insert_manufacturer"
ON devices FOR INSERT
TO authenticated
WITH CHECK (is_manufacturer(auth.uid()));

CREATE POLICY "devices_select_manufacturer"
ON devices FOR SELECT
TO authenticated
USING (is_manufacturer(auth.uid()));

CREATE POLICY "devices_select_lab_member"
ON devices FOR SELECT
TO authenticated
USING (
    laboratory_id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
);

CREATE POLICY "devices_update_manufacturer"
ON devices FOR UPDATE
TO authenticated
USING (is_manufacturer(auth.uid()))
WITH CHECK (is_manufacturer(auth.uid()));

CREATE POLICY "devices_update_lab_admin"
ON devices FOR UPDATE
TO authenticated
USING (
    laboratory_id IS NOT NULL AND
    is_lab_admin(laboratory_id, auth.uid())
)
WITH CHECK (true);

-- measurements
CREATE POLICY "measurements_insert_all"
ON measurements FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "measurements_select_lab_member"
ON measurements FOR SELECT
TO authenticated
USING (
    device_id IN (
        SELECT id FROM devices
        WHERE laboratory_id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
    )
);

-- ============================================
-- VÉRIFICATION
-- ============================================

SELECT 'Politiques créées:' as info;
SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('profiles', 'laboratories', 'user_laboratories', 'laboratory_invites', 'manufacturers', 'devices', 'measurements')
ORDER BY tablename, policyname;

SELECT 'Fonctions créées:' as info;
SELECT proname as function_name
FROM pg_proc
WHERE proname IN ('is_lab_admin', 'is_lab_member', 'is_manufacturer', 'get_user_lab_ids', 'create_laboratory_with_admin')
AND pronamespace = 'public'::regnamespace;
