-- ÉTAPE 1: Réactiver RLS
ALTER TABLE laboratories ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_laboratories ENABLE ROW LEVEL SECURITY;
ALTER TABLE laboratory_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE measurements ENABLE ROW LEVEL SECURITY;

-- ÉTAPE 2: Supprimer TOUTES les anciennes politiques
DROP POLICY IF EXISTS "Users can create labs" ON laboratories;
DROP POLICY IF EXISTS "Lab admins can update" ON laboratories;
DROP POLICY IF EXISTS "Users see their labs" ON laboratories;
DROP POLICY IF EXISTS "Users can insert into user_laboratories" ON user_laboratories;
DROP POLICY IF EXISTS "Lab admins can update members" ON user_laboratories;
DROP POLICY IF EXISTS "Lab admins can delete members" ON user_laboratories;
DROP POLICY IF EXISTS "Users can create invite codes" ON laboratory_invites;
DROP POLICY IF EXISTS "Anyone can read active invite codes" ON laboratory_invites;
DROP POLICY IF EXISTS "Lab admins can update invites" ON laboratory_invites;
DROP POLICY IF EXISTS "Manufacturers can create devices" ON devices;
DROP POLICY IF EXISTS "Manufacturers can update devices" ON devices;
DROP POLICY IF EXISTS "Lab admins can update their devices" ON devices;
DROP POLICY IF EXISTS "Users see lab devices" ON devices;

-- ÉTAPE 3: Créer des politiques TRÈS PERMISSIVES pour le développement

-- Laboratories: Tout le monde peut tout faire (DEV ONLY)
CREATE POLICY "Allow all on laboratories"
ON laboratories
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- User Laboratories: Tout le monde peut tout faire (DEV ONLY)
CREATE POLICY "Allow all on user_laboratories"
ON user_laboratories
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Laboratory Invites: Tout le monde peut tout faire (DEV ONLY)
CREATE POLICY "Allow all on laboratory_invites"
ON laboratory_invites
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Devices: Tout le monde peut tout faire (DEV ONLY)
CREATE POLICY "Allow all on devices"
ON devices
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Measurements: Tout le monde peut tout faire (DEV ONLY)
CREATE POLICY "Allow all on measurements"
ON measurements
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Profiles: Permettre la lecture et la mise à jour
DROP POLICY IF EXISTS "Users can read profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Allow all on profiles"
ON profiles
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Vérifier les politiques
SELECT
    schemaname,
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
