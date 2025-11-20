-- Correction des politiques RLS pour laboratory_invites
-- Problème : La politique "Lab admins can manage invites" n'autorise pas explicitement l'INSERT

-- Supprimer l'ancienne politique trop restrictive
DROP POLICY IF EXISTS "Lab admins can manage invites" ON laboratory_invites;

-- Politique pour permettre aux admins de lire tous les codes de leur labo
CREATE POLICY "Lab admins can view invites" ON laboratory_invites
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratory_invites.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Politique pour permettre aux admins d'insérer des codes pour leur labo
CREATE POLICY "Lab admins can insert invites" ON laboratory_invites
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratory_invites.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Politique pour permettre aux admins de mettre à jour les codes de leur labo
CREATE POLICY "Lab admins can update invites" ON laboratory_invites
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratory_invites.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );

-- Politique pour permettre aux admins de supprimer les codes de leur labo
CREATE POLICY "Lab admins can delete invites" ON laboratory_invites
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratory_invites.laboratory_id
            AND user_laboratories.user_id = auth.uid()
            AND user_laboratories.is_admin = TRUE
        )
    );
