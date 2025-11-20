-- ============================================
-- CORRECTION RLS SÉCURISÉE SANS RÉCURSION
-- Solution: Utiliser des fonctions pour briser la récursion
-- ============================================

-- ÉTAPE 1: Supprimer TOUTES les anciennes politiques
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

-- ÉTAPE 2: Supprimer les anciennes fonctions si elles existent
DROP FUNCTION IF EXISTS is_lab_admin(UUID, UUID);
DROP FUNCTION IF EXISTS is_lab_member(UUID, UUID);
DROP FUNCTION IF EXISTS is_manufacturer(UUID);
DROP FUNCTION IF EXISTS get_user_lab_ids(UUID);

-- ÉTAPE 3: Créer des fonctions helper pour éviter la récursion

-- Fonction: Vérifier si l'utilisateur est admin d'un labo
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

-- Fonction: Vérifier si l'utilisateur est membre d'un labo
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

-- Fonction: Vérifier si l'utilisateur est manufacturer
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

-- Fonction: Obtenir les IDs des labos dont l'utilisateur est membre
CREATE OR REPLACE FUNCTION get_user_lab_ids(usr_id UUID)
RETURNS TABLE(laboratory_id UUID) AS $$
BEGIN
    RETURN QUERY
    SELECT ul.laboratory_id
    FROM user_laboratories ul
    WHERE ul.user_id = usr_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================
-- TABLE: profiles
-- ============================================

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

-- ============================================
-- TABLE: laboratories
-- ============================================

-- Tout utilisateur authentifié peut créer un labo
CREATE POLICY "laboratories_insert"
ON laboratories FOR INSERT
TO authenticated
WITH CHECK (true);

-- L'utilisateur peut voir les labos dont il est membre (utilise la fonction)
CREATE POLICY "laboratories_select_member"
ON laboratories FOR SELECT
TO authenticated
USING (
    id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
);

-- Seuls les admins peuvent modifier leur labo (utilise la fonction)
CREATE POLICY "laboratories_update_admin"
ON laboratories FOR UPDATE
TO authenticated
USING (is_lab_admin(id, auth.uid()))
WITH CHECK (is_lab_admin(id, auth.uid()));

-- Seuls les admins peuvent supprimer leur labo
CREATE POLICY "laboratories_delete_admin"
ON laboratories FOR DELETE
TO authenticated
USING (is_lab_admin(id, auth.uid()));

-- ============================================
-- TABLE: user_laboratories (SANS RÉCURSION!)
-- ============================================

-- L'utilisateur peut s'ajouter lui-même à un labo
CREATE POLICY "user_laboratories_insert_self"
ON user_laboratories FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- L'utilisateur peut voir les membres des labos dont il est membre
CREATE POLICY "user_laboratories_select_member"
ON user_laboratories FOR SELECT
TO authenticated
USING (
    laboratory_id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
);

-- Seuls les admins peuvent modifier les membres (utilise la fonction)
CREATE POLICY "user_laboratories_update_admin"
ON user_laboratories FOR UPDATE
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()))
WITH CHECK (is_lab_admin(laboratory_id, auth.uid()));

-- Seuls les admins peuvent retirer des membres
CREATE POLICY "user_laboratories_delete_admin"
ON user_laboratories FOR DELETE
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()));

-- ============================================
-- TABLE: laboratory_invites
-- ============================================

-- Tout utilisateur authentifié peut créer un code d'invitation
CREATE POLICY "laboratory_invites_insert"
ON laboratory_invites FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

-- Tout le monde peut voir les codes ACTIFS (pour vérification lors du join)
CREATE POLICY "laboratory_invites_select_active"
ON laboratory_invites FOR SELECT
TO authenticated
USING (is_active = true);

-- Les admins peuvent voir TOUS les codes de leur labo
CREATE POLICY "laboratory_invites_select_admin"
ON laboratory_invites FOR SELECT
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()));

-- Les admins peuvent modifier les codes de leur labo
CREATE POLICY "laboratory_invites_update_admin"
ON laboratory_invites FOR UPDATE
TO authenticated
USING (is_lab_admin(laboratory_id, auth.uid()))
WITH CHECK (is_lab_admin(laboratory_id, auth.uid()));

-- ============================================
-- TABLE: manufacturers
-- ============================================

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

-- ============================================
-- TABLE: devices
-- ============================================

-- Les manufacturers peuvent créer des appareils
CREATE POLICY "devices_insert_manufacturer"
ON devices FOR INSERT
TO authenticated
WITH CHECK (is_manufacturer(auth.uid()));

-- Les manufacturers peuvent voir TOUS les appareils
CREATE POLICY "devices_select_manufacturer"
ON devices FOR SELECT
TO authenticated
USING (is_manufacturer(auth.uid()));

-- Les utilisateurs peuvent voir les appareils de leurs labos
CREATE POLICY "devices_select_lab_member"
ON devices FOR SELECT
TO authenticated
USING (
    laboratory_id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
);

-- Les manufacturers peuvent modifier TOUS les appareils
CREATE POLICY "devices_update_manufacturer"
ON devices FOR UPDATE
TO authenticated
USING (is_manufacturer(auth.uid()))
WITH CHECK (is_manufacturer(auth.uid()));

-- Les admins de labo peuvent modifier les appareils de leur labo
CREATE POLICY "devices_update_lab_admin"
ON devices FOR UPDATE
TO authenticated
USING (
    laboratory_id IS NOT NULL AND
    is_lab_admin(laboratory_id, auth.uid())
)
WITH CHECK (true);

-- ============================================
-- TABLE: measurements
-- ============================================

-- N'importe qui peut insérer des mesures (pour MQTT)
CREATE POLICY "measurements_insert_all"
ON measurements FOR INSERT
TO authenticated
WITH CHECK (true);

-- Les utilisateurs peuvent voir les mesures des appareils de leurs labos
CREATE POLICY "measurements_select_lab_member"
ON measurements FOR SELECT
TO authenticated
USING (
    device_id IN (
        SELECT id FROM devices
        WHERE laboratory_id IN (SELECT laboratory_id FROM get_user_lab_ids(auth.uid()))
    )
);

-- IMPORTANT: Les manufacturers NE PEUVENT PAS voir les mesures
-- (pas de politique créée pour eux sur cette table)

-- ============================================
-- VÉRIFICATION FINALE
-- ============================================

-- Afficher toutes les politiques créées
SELECT
    tablename,
    policyname,
    cmd as operation
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('profiles', 'laboratories', 'user_laboratories', 'laboratory_invites', 'manufacturers', 'devices', 'measurements')
ORDER BY tablename, policyname;

-- Vérifier que RLS est activé
SELECT
    tablename,
    CASE WHEN rowsecurity THEN 'ENABLED ✓' ELSE 'DISABLED ✗' END as rls_status
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('profiles', 'laboratories', 'user_laboratories', 'laboratory_invites', 'manufacturers', 'devices', 'measurements')
ORDER BY tablename;

-- Lister les fonctions créées
SELECT
    proname as function_name,
    pg_get_function_arguments(oid) as arguments,
    prokind as kind
FROM pg_proc
WHERE proname IN ('is_lab_admin', 'is_lab_member', 'is_manufacturer', 'get_user_lab_ids')
AND pronamespace = 'public'::regnamespace;
