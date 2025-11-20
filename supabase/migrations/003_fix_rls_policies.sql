-- Correction des politiques RLS pour permettre la création de laboratoires

-- 1. Supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Users can create labs" ON laboratories;
DROP POLICY IF EXISTS "Users can insert into user_laboratories" ON user_laboratories;
DROP POLICY IF EXISTS "Users can create invite codes" ON laboratory_invites;

-- 2. Permettre aux utilisateurs authentifiés de créer des laboratoires
CREATE POLICY "Users can create labs"
ON laboratories
FOR INSERT
TO authenticated
WITH CHECK (true);

-- 3. Permettre aux utilisateurs de s'ajouter à un laboratoire
CREATE POLICY "Users can insert into user_laboratories"
ON user_laboratories
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 4. Permettre aux utilisateurs de créer des codes d'invitation pour leurs labos
CREATE POLICY "Users can create invite codes"
ON laboratory_invites
FOR INSERT
TO authenticated
WITH CHECK (true);

-- 5. Permettre la mise à jour des laboratoires par leurs admins
DROP POLICY IF EXISTS "Lab admins can update" ON laboratories;
CREATE POLICY "Lab admins can update"
ON laboratories
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM user_laboratories
        WHERE user_laboratories.laboratory_id = laboratories.id
        AND user_laboratories.user_id = auth.uid()
        AND user_laboratories.is_admin = TRUE
    )
);

-- 6. Permettre la mise à jour des codes d'invitation par les admins
DROP POLICY IF EXISTS "Lab admins can update invites" ON laboratory_invites;
CREATE POLICY "Lab admins can update invites"
ON laboratory_invites
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM user_laboratories
        WHERE user_laboratories.laboratory_id = laboratory_invites.laboratory_id
        AND user_laboratories.user_id = auth.uid()
        AND user_laboratories.is_admin = TRUE
    )
);

-- 7. Permettre la lecture des codes d'invitation actifs (pour vérification lors de la jointure)
DROP POLICY IF EXISTS "Anyone can read active invite codes" ON laboratory_invites;
CREATE POLICY "Anyone can read active invite codes"
ON laboratory_invites
FOR SELECT
TO authenticated
USING (is_active = true);

-- 8. Permettre aux admins de gérer les membres (user_laboratories)
DROP POLICY IF EXISTS "Lab admins can update members" ON user_laboratories;
CREATE POLICY "Lab admins can update members"
ON user_laboratories
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM user_laboratories ul
        WHERE ul.laboratory_id = user_laboratories.laboratory_id
        AND ul.user_id = auth.uid()
        AND ul.is_admin = TRUE
    )
);

DROP POLICY IF EXISTS "Lab admins can delete members" ON user_laboratories;
CREATE POLICY "Lab admins can delete members"
ON user_laboratories
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM user_laboratories ul
        WHERE ul.laboratory_id = user_laboratories.laboratory_id
        AND ul.user_id = auth.uid()
        AND ul.is_admin = TRUE
    )
);

-- 9. Permettre aux utilisateurs de créer des appareils (constructeurs)
DROP POLICY IF EXISTS "Manufacturers can create devices" ON devices;
CREATE POLICY "Manufacturers can create devices"
ON devices
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'manufacturer'
    )
);

-- 10. Permettre aux constructeurs de mettre à jour leurs appareils
DROP POLICY IF EXISTS "Manufacturers can update devices" ON devices;
CREATE POLICY "Manufacturers can update devices"
ON devices
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'manufacturer'
    )
);

-- 11. Permettre aux admins de labo de mettre à jour les appareils de leur labo
DROP POLICY IF EXISTS "Lab admins can update their devices" ON devices;
CREATE POLICY "Lab admins can update their devices"
ON devices
FOR UPDATE
TO authenticated
USING (
    laboratory_id IN (
        SELECT laboratory_id FROM user_laboratories
        WHERE user_id = auth.uid()
        AND is_admin = TRUE
    )
);

COMMIT;
