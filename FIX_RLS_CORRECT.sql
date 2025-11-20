-- ============================================
-- CORRECTION COMPLÈTE DES POLITIQUES RLS
-- À exécuter dans Supabase SQL Editor
-- ============================================

-- ÉTAPE 1: Supprimer TOUTES les anciennes politiques pour repartir de zéro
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

-- ÉTAPE 2: Créer les politiques CORRECTES pour chaque table

-- ============================================
-- TABLE: profiles
-- ============================================

-- Tout utilisateur authentifié peut lire tous les profils
CREATE POLICY "Enable read access for authenticated users"
ON profiles FOR SELECT
TO authenticated
USING (true);

-- Un utilisateur peut modifier son propre profil
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Un utilisateur peut insérer son propre profil (lors de l'inscription)
CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- ============================================
-- TABLE: laboratories
-- ============================================

-- N'IMPORTE QUEL utilisateur authentifié peut créer un laboratoire
CREATE POLICY "Authenticated users can create laboratories"
ON laboratories FOR INSERT
TO authenticated
WITH CHECK (true);

-- Les utilisateurs peuvent voir les labos dont ils sont membres
CREATE POLICY "Users can view their laboratories"
ON laboratories FOR SELECT
TO authenticated
USING (
    id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
    )
);

-- Les admins peuvent modifier leur laboratoire
CREATE POLICY "Lab admins can update their laboratory"
ON laboratories FOR UPDATE
TO authenticated
USING (
    id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
)
WITH CHECK (
    id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
);

-- ============================================
-- TABLE: user_laboratories
-- ============================================

-- Tout utilisateur authentifié peut s'ajouter à un labo (lors de création ou jointure)
CREATE POLICY "Users can insert themselves into user_laboratories"
ON user_laboratories FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Les utilisateurs peuvent voir les membres de leurs labos
CREATE POLICY "Users can view members of their laboratories"
ON user_laboratories FOR SELECT
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
    )
);

-- Les admins peuvent modifier les membres (pour promouvoir/rétrograder)
CREATE POLICY "Lab admins can update members"
ON user_laboratories FOR UPDATE
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
)
WITH CHECK (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
);

-- Les admins peuvent retirer des membres
CREATE POLICY "Lab admins can delete members"
ON user_laboratories FOR DELETE
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
);

-- ============================================
-- TABLE: laboratory_invites
-- ============================================

-- Tout utilisateur authentifié peut créer un code d'invitation
CREATE POLICY "Authenticated users can create invite codes"
ON laboratory_invites FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

-- Tout utilisateur authentifié peut voir les codes ACTIFS (pour vérification)
CREATE POLICY "Anyone can view active invite codes"
ON laboratory_invites FOR SELECT
TO authenticated
USING (is_active = true);

-- Les admins peuvent voir TOUS les codes de leur labo
CREATE POLICY "Lab admins can view all their invite codes"
ON laboratory_invites FOR SELECT
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
);

-- Les admins peuvent modifier les codes de leur labo
CREATE POLICY "Lab admins can update their invite codes"
ON laboratory_invites FOR UPDATE
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
)
WITH CHECK (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
);

-- ============================================
-- TABLE: manufacturers
-- ============================================

-- Les utilisateurs peuvent créer leur profil manufacturer
CREATE POLICY "Users can create manufacturer profile"
ON manufacturers FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Tout le monde peut voir les manufacturers
CREATE POLICY "Anyone can view manufacturers"
ON manufacturers FOR SELECT
TO authenticated
USING (true);

-- Un manufacturer peut modifier son propre profil
CREATE POLICY "Manufacturers can update own profile"
ON manufacturers FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- ============================================
-- TABLE: devices
-- ============================================

-- Les manufacturers peuvent créer des appareils
CREATE POLICY "Manufacturers can create devices"
ON devices FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
        AND role = 'manufacturer'
    )
);

-- Les manufacturers peuvent voir TOUS les appareils
CREATE POLICY "Manufacturers can view all devices"
ON devices FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
        AND role = 'manufacturer'
    )
);

-- Les utilisateurs peuvent voir les appareils de leur labo
CREATE POLICY "Users can view their lab devices"
ON devices FOR SELECT
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
    )
);

-- Les manufacturers peuvent modifier TOUS les appareils
CREATE POLICY "Manufacturers can update all devices"
ON devices FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
        AND role = 'manufacturer'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
        AND role = 'manufacturer'
    )
);

-- Les admins de labo peuvent modifier les appareils de leur labo (pour import/export)
CREATE POLICY "Lab admins can update their devices"
ON devices FOR UPDATE
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id
        FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = true
    )
)
WITH CHECK (true); -- Permet de changer laboratory_id

-- ============================================
-- TABLE: measurements
-- ============================================

-- N'importe qui peut insérer des mesures (pour MQTT)
CREATE POLICY "Anyone can insert measurements"
ON measurements FOR INSERT
TO authenticated
WITH CHECK (true);

-- Les utilisateurs peuvent voir les mesures des appareils de leur labo
CREATE POLICY "Users can view their lab measurements"
ON measurements FOR SELECT
TO authenticated
USING (
    device_id IN (
        SELECT id FROM devices
        WHERE laboratory_id IN (
            SELECT laboratory_id
            FROM user_laboratories
            WHERE user_id = auth.uid()
        )
    )
);

-- IMPORTANT: Les manufacturers NE PEUVENT PAS voir les mesures
-- (ils voient seulement les appareils, pas les données de prélèvement)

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
