-- ===============================================
-- Fix: Configuration du bucket device-configs
-- ===============================================

-- 1. Vérifier si le bucket existe
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE name = 'device-configs';

-- 2. Si le bucket n'existe pas, le créer
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'device-configs',
  'device-configs',
  false,  -- Private bucket
  52428800,  -- 50 MB max
  ARRAY[
    'application/octet-stream',
    'application/macbinary',
    'application/x-binary',
    'application/binary',
    'application/x-macbinary'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  allowed_mime_types = ARRAY[
    'application/octet-stream',
    'application/macbinary',
    'application/x-binary',
    'application/binary',
    'application/x-macbinary'
  ]::text[],
  file_size_limit = 52428800;

-- 3. Vérification
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE name = 'device-configs';

-- 4. Créer les policies RLS pour le bucket (si nécessaire)
-- Policy: Permettre aux utilisateurs manufacturer d'uploader
CREATE POLICY IF NOT EXISTS "Manufacturers can upload configs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'device-configs'
  AND (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('manufacturer', 'admin')
    )
  )
);

-- Policy: Permettre aux manufacturers de lire leurs propres fichiers
CREATE POLICY IF NOT EXISTS "Manufacturers can read their configs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'device-configs'
  AND (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('manufacturer', 'admin')
    )
  )
);

-- Policy: Permettre aux manufacturers de supprimer leurs fichiers
CREATE POLICY IF NOT EXISTS "Manufacturers can delete their configs"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'device-configs'
  AND (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('manufacturer', 'admin')
    )
  )
);

-- 5. Vérifier les policies
SELECT
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'objects'
AND schemaname = 'storage';
