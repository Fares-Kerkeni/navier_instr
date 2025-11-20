-- ============================================
-- CORRECTION RLS SANS RÉCURSION
-- À exécuter dans Supabase SQL Editor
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

-- ============================================
-- TABLE: profiles
-- ============================================

CREATE POLICY "Enable read access for all authenticated users"
ON profiles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- ============================================
-- TABLE: laboratories
-- ============================================

-- IMPORTANT: Politiques SANS référence à user_laboratories pour éviter la récursion

CREATE POLICY "Anyone can create laboratories"
ON laboratories FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can view laboratories"
ON laboratories FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Anyone can update laboratories"
ON laboratories FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- ============================================
-- TABLE: user_laboratories (SANS RÉCURSION!)
-- ============================================

-- Politique simple: l'utilisateur peut s'ajouter lui-même
CREATE POLICY "Users can insert themselves"
ON user_laboratories FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Tout le monde peut voir les membres
CREATE POLICY "Anyone can view members"
ON user_laboratories FOR SELECT
TO authenticated
USING (true);

-- Seul l'utilisateur lui-même ou un admin peut modifier
CREATE POLICY "Users and admins can update members"
ON user_laboratories FOR UPDATE
TO authenticated
USING (user_id = auth.uid() OR is_admin = true)
WITH CHECK (user_id = auth.uid() OR is_admin = true);

-- Seul l'utilisateur lui-même ou un admin peut supprimer
CREATE POLICY "Users and admins can delete members"
ON user_laboratories FOR DELETE
TO authenticated
USING (user_id = auth.uid() OR is_admin = true);

-- ============================================
-- TABLE: laboratory_invites
-- ============================================

CREATE POLICY "Anyone can create invite codes"
ON laboratory_invites FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

CREATE POLICY "Anyone can view active invite codes"
ON laboratory_invites FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "Anyone can update invite codes"
ON laboratory_invites FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- ============================================
-- TABLE: manufacturers
-- ============================================

CREATE POLICY "Users can create manufacturer profile"
ON manufacturers FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

CREATE POLICY "Anyone can view manufacturers"
ON manufacturers FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Manufacturers can update own profile"
ON manufacturers FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- ============================================
-- TABLE: devices
-- ============================================

-- Tout le monde peut créer des appareils (pour le développement)
CREATE POLICY "Anyone can create devices"
ON devices FOR INSERT
TO authenticated
WITH CHECK (true);

-- Tout le monde peut voir les appareils
CREATE POLICY "Anyone can view devices"
ON devices FOR SELECT
TO authenticated
USING (true);

-- Tout le monde peut modifier les appareils
CREATE POLICY "Anyone can update devices"
ON devices FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- ============================================
-- TABLE: measurements
-- ============================================

-- Tout le monde peut insérer des mesures (pour MQTT)
CREATE POLICY "Anyone can insert measurements"
ON measurements FOR INSERT
TO authenticated
WITH CHECK (true);

-- Tout le monde peut voir les mesures
CREATE POLICY "Anyone can view measurements"
ON measurements FOR SELECT
TO authenticated
USING (true);

-- ============================================
-- VÉRIFICATION FINALE
-- ============================================

-- Afficher toutes les politiques créées
SELECT
    tablename,
    policyname,
    cmd as operation,
    CASE
        WHEN roles = '{authenticated}' THEN 'authenticated'
        ELSE roles::text
    END as roles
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
