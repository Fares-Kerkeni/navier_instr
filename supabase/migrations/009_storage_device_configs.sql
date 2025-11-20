-- Migration: Supabase Storage pour fichiers de configuration .bin
-- Description: Configuration du bucket de stockage avec politiques RLS

-- =====================================================
-- 1. Créer le bucket de stockage
-- =====================================================

-- Insérer le bucket s'il n'existe pas déjà
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'device-configs',
  'device-configs',
  false, -- Bucket privé
  52428800, -- 50 MB max par fichier
  ARRAY[
    'application/octet-stream',
    'application/x-binary',
    'application/bin',
    'text/plain'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 2. Politiques RLS pour le bucket
-- =====================================================

-- Supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Manufacturers can upload config files" ON storage.objects;
DROP POLICY IF EXISTS "Manufacturers can view their config files" ON storage.objects;
DROP POLICY IF EXISTS "Manufacturers can update their config files" ON storage.objects;
DROP POLICY IF EXISTS "Manufacturers can delete their config files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can manage all config files" ON storage.objects;

-- Politique: Les fabricants peuvent uploader leurs fichiers de config
-- Format du chemin: {manufacturer_id}/{model_id}/{version}/config.bin
CREATE POLICY "Manufacturers can upload config files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'device-configs' AND
    -- Vérifier que le chemin commence par le manufacturer_id de l'utilisateur
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND (storage.objects.name LIKE user_manufacturers.manufacturer_id::text || '/%')
    )
  );

-- Politique: Les fabricants peuvent voir leurs fichiers
CREATE POLICY "Manufacturers can view their config files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'device-configs' AND
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND (storage.objects.name LIKE user_manufacturers.manufacturer_id::text || '/%')
    )
  );

-- Politique: Les fabricants peuvent mettre à jour leurs fichiers
CREATE POLICY "Manufacturers can update their config files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'device-configs' AND
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND (storage.objects.name LIKE user_manufacturers.manufacturer_id::text || '/%')
    )
  );

-- Politique: Les fabricants peuvent supprimer leurs fichiers
CREATE POLICY "Manufacturers can delete their config files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'device-configs' AND
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND (storage.objects.name LIKE user_manufacturers.manufacturer_id::text || '/%')
    )
  );

-- Politique: Les admins peuvent tout gérer
CREATE POLICY "Admins can manage all config files"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id = 'device-configs' AND
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    bucket_id = 'device-configs' AND
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- =====================================================
-- 3. Fonction utilitaire pour générer le chemin de stockage
-- =====================================================

CREATE OR REPLACE FUNCTION generate_config_file_path(
  p_manufacturer_id UUID,
  p_model_id UUID,
  p_version VARCHAR,
  p_filename VARCHAR
)
RETURNS TEXT AS $$
BEGIN
  RETURN p_manufacturer_id::text || '/' ||
         p_model_id::text || '/' ||
         p_version || '/' ||
         p_filename;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- =====================================================
-- 4. Fonction pour obtenir l'URL signée d'un fichier de config
-- =====================================================

CREATE OR REPLACE FUNCTION get_config_file_signed_url(
  p_config_version_id UUID,
  p_expires_in INTEGER DEFAULT 3600 -- 1 heure par défaut
)
RETURNS TEXT AS $$
DECLARE
  v_file_path TEXT;
BEGIN
  -- Récupérer le chemin du fichier
  SELECT file_path INTO v_file_path
  FROM public.device_config_versions
  WHERE id = p_config_version_id;

  IF v_file_path IS NULL THEN
    RETURN NULL;
  END IF;

  -- Note: Cette fonction retourne juste le chemin
  -- L'URL signée sera générée côté application avec le SDK Supabase
  RETURN v_file_path;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_config_file_signed_url IS 'Retourne le chemin du fichier de configuration (l''URL signée sera générée par le SDK Supabase)';
