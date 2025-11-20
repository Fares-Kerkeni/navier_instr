-- Permettre aux constructeurs d'accéder aux laboratoires via une session temporaire valide
-- À exécuter dans Supabase SQL Editor

-- Créer une politique RLS pour permettre aux constructeurs avec session valide de lire les laboratoires
CREATE POLICY "Manufacturers with valid session can read laboratories"
ON laboratories
FOR SELECT
TO authenticated
USING (
  -- Vérifier si l'utilisateur a une session temporaire active pour ce laboratoire
  EXISTS (
    SELECT 1
    FROM manufacturer_temp_sessions mts
    WHERE mts.laboratory_id = laboratories.id
      AND mts.manufacturer_user_id = auth.uid()
      AND mts.expires_at > NOW()
  )
);

-- Vérifier les politiques existantes
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'laboratories'
ORDER BY policyname;
