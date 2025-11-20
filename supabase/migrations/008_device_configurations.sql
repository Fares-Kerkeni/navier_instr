-- Migration: Device Configuration Management System
-- Description: Tables pour gérer les fichiers de configuration (.bin) par modèle d'appareil avec versioning

-- =====================================================
-- 1. Table: device_models
-- Description: Types/modèles d'appareils du fabricant
-- =====================================================
CREATE TABLE IF NOT EXISTS public.device_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id UUID NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,
  model_name VARCHAR(255) NOT NULL,
  description TEXT,
  hardware_version VARCHAR(50),
  default_firmware_version VARCHAR(50),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Contrainte: un modèle unique par fabricant
  CONSTRAINT unique_model_per_manufacturer UNIQUE (manufacturer_id, model_name)
);

-- Index pour recherche rapide
CREATE INDEX idx_device_models_manufacturer ON public.device_models(manufacturer_id);
CREATE INDEX idx_device_models_name ON public.device_models(model_name);

-- =====================================================
-- 2. Table: device_config_versions
-- Description: Versions de fichiers de configuration
-- =====================================================
CREATE TABLE IF NOT EXISTS public.device_config_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES public.device_models(id) ON DELETE CASCADE,
  manufacturer_id UUID NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,

  -- Informations de version
  version VARCHAR(50) NOT NULL, -- ex: "1.0.0", "2.1.3"
  version_name VARCHAR(255), -- ex: "Config Production Hiver 2024"
  description TEXT,
  changelog TEXT, -- Notes de version

  -- Fichier de configuration
  file_path TEXT NOT NULL, -- Chemin dans Supabase Storage
  file_name VARCHAR(255) NOT NULL, -- Nom original du fichier
  file_size BIGINT, -- Taille en octets
  file_hash VARCHAR(64), -- SHA-256 hash pour intégrité

  -- Métadonnées de configuration
  config_metadata JSONB DEFAULT '{}'::jsonb, -- Paramètres techniques

  -- Statut et déploiement
  is_active BOOLEAN DEFAULT true,
  is_stable BOOLEAN DEFAULT false, -- Version stable/production
  is_deprecated BOOLEAN DEFAULT false,
  deprecation_reason TEXT,

  -- Tracking
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Contrainte: une version unique par modèle
  CONSTRAINT unique_version_per_model UNIQUE (model_id, version)
);

-- Index pour recherche et tri
CREATE INDEX idx_config_versions_model ON public.device_config_versions(model_id);
CREATE INDEX idx_config_versions_manufacturer ON public.device_config_versions(manufacturer_id);
CREATE INDEX idx_config_versions_active ON public.device_config_versions(is_active);
CREATE INDEX idx_config_versions_stable ON public.device_config_versions(is_stable);
CREATE INDEX idx_config_versions_created ON public.device_config_versions(created_at DESC);

-- =====================================================
-- 3. Table: device_config_deployments
-- Description: Déploiements de config sur les appareils
-- =====================================================
CREATE TABLE IF NOT EXISTS public.device_config_deployments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  config_version_id UUID NOT NULL REFERENCES public.device_config_versions(id) ON DELETE CASCADE,

  -- Statut du déploiement
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  -- pending, sending, sent, acknowledged, applied, failed, cancelled

  -- MQTT tracking
  mqtt_topic VARCHAR(500),
  mqtt_message_id VARCHAR(255),

  -- Résultat
  deployment_result TEXT,
  error_message TEXT,
  device_response JSONB,

  -- Timing
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  acknowledged_at TIMESTAMPTZ,
  applied_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,

  -- Tracking utilisateur
  deployed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Métadonnées
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Index pour recherche rapide
CREATE INDEX idx_config_deployments_device ON public.device_config_deployments(device_id);
CREATE INDEX idx_config_deployments_config ON public.device_config_deployments(config_version_id);
CREATE INDEX idx_config_deployments_status ON public.device_config_deployments(status);
CREATE INDEX idx_config_deployments_created ON public.device_config_deployments(created_at DESC);

-- =====================================================
-- 4. Ajout de colonnes à la table devices
-- Description: Lien vers le modèle et config active
-- =====================================================

-- Ajouter la colonne model_id si elle n'existe pas déjà
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'devices' AND column_name = 'model_id'
  ) THEN
    ALTER TABLE public.devices ADD COLUMN model_id UUID REFERENCES public.device_models(id);
  END IF;
END $$;

-- Ajouter la colonne current_config_version_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'devices' AND column_name = 'current_config_version_id'
  ) THEN
    ALTER TABLE public.devices ADD COLUMN current_config_version_id UUID REFERENCES public.device_config_versions(id);
  END IF;
END $$;

-- Index
CREATE INDEX IF NOT EXISTS idx_devices_model ON public.devices(model_id);
CREATE INDEX IF NOT EXISTS idx_devices_current_config ON public.devices(current_config_version_id);

-- =====================================================
-- 5. Fonctions de mise à jour automatique
-- =====================================================

-- Fonction: Mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers pour updated_at
DROP TRIGGER IF EXISTS update_device_models_updated_at ON public.device_models;
CREATE TRIGGER update_device_models_updated_at
  BEFORE UPDATE ON public.device_models
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_device_config_versions_updated_at ON public.device_config_versions;
CREATE TRIGGER update_device_config_versions_updated_at
  BEFORE UPDATE ON public.device_config_versions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_device_config_deployments_updated_at ON public.device_config_deployments;
CREATE TRIGGER update_device_config_deployments_updated_at
  BEFORE UPDATE ON public.device_config_deployments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 6. Row Level Security (RLS) Policies
-- =====================================================

-- Activer RLS sur toutes les tables
ALTER TABLE public.device_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_config_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_config_deployments ENABLE ROW LEVEL SECURITY;

-- ========== device_models ==========

-- Les admins voient tout
CREATE POLICY "Admins can view all device models"
  ON public.device_models FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Les fabricants voient leurs propres modèles
CREATE POLICY "Manufacturers can view their device models"
  ON public.device_models FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_models.manufacturer_id
    )
  );

-- Les fabricants peuvent créer leurs modèles
CREATE POLICY "Manufacturers can create their device models"
  ON public.device_models FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_models.manufacturer_id
    )
  );

-- Les fabricants peuvent modifier leurs modèles
CREATE POLICY "Manufacturers can update their device models"
  ON public.device_models FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_models.manufacturer_id
    )
  );

-- Les fabricants peuvent supprimer leurs modèles
CREATE POLICY "Manufacturers can delete their device models"
  ON public.device_models FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_models.manufacturer_id
    )
  );

-- ========== device_config_versions ==========

-- Les admins voient toutes les versions
CREATE POLICY "Admins can view all config versions"
  ON public.device_config_versions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Les fabricants voient leurs versions
CREATE POLICY "Manufacturers can view their config versions"
  ON public.device_config_versions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_config_versions.manufacturer_id
    )
  );

-- Les fabricants peuvent créer des versions
CREATE POLICY "Manufacturers can create config versions"
  ON public.device_config_versions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_config_versions.manufacturer_id
    )
  );

-- Les fabricants peuvent modifier leurs versions
CREATE POLICY "Manufacturers can update their config versions"
  ON public.device_config_versions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_config_versions.manufacturer_id
    )
  );

-- Les fabricants peuvent supprimer leurs versions
CREATE POLICY "Manufacturers can delete their config versions"
  ON public.device_config_versions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_manufacturers
      WHERE user_manufacturers.user_id = auth.uid()
        AND user_manufacturers.manufacturer_id = device_config_versions.manufacturer_id
    )
  );

-- ========== device_config_deployments ==========

-- Les admins voient tous les déploiements
CREATE POLICY "Admins can view all deployments"
  ON public.device_config_deployments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Les fabricants voient les déploiements de leurs appareils
CREATE POLICY "Manufacturers can view their deployments"
  ON public.device_config_deployments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.devices
      JOIN public.user_manufacturers ON devices.manufacturer_id = user_manufacturers.manufacturer_id
      WHERE devices.id = device_config_deployments.device_id
        AND user_manufacturers.user_id = auth.uid()
    )
  );

-- Les laboratoires voient les déploiements de leurs appareils
CREATE POLICY "Laboratories can view their devices deployments"
  ON public.device_config_deployments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.devices
      JOIN public.user_laboratories ON devices.laboratory_id = user_laboratories.laboratory_id
      WHERE devices.id = device_config_deployments.device_id
        AND user_laboratories.user_id = auth.uid()
    )
  );

-- Les fabricants peuvent créer des déploiements pour leurs appareils
CREATE POLICY "Manufacturers can create deployments"
  ON public.device_config_deployments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.devices
      JOIN public.user_manufacturers ON devices.manufacturer_id = user_manufacturers.manufacturer_id
      WHERE devices.id = device_config_deployments.device_id
        AND user_manufacturers.user_id = auth.uid()
    )
  );

-- Les fabricants peuvent modifier leurs déploiements
CREATE POLICY "Manufacturers can update their deployments"
  ON public.device_config_deployments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.devices
      JOIN public.user_manufacturers ON devices.manufacturer_id = user_manufacturers.manufacturer_id
      WHERE devices.id = device_config_deployments.device_id
        AND user_manufacturers.user_id = auth.uid()
    )
  );

-- =====================================================
-- 7. Fonctions utilitaires
-- =====================================================

-- Fonction: Obtenir la dernière version stable pour un modèle
CREATE OR REPLACE FUNCTION get_latest_stable_config(p_model_id UUID)
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT id FROM public.device_config_versions
    WHERE model_id = p_model_id
      AND is_active = true
      AND is_stable = true
      AND is_deprecated = false
    ORDER BY created_at DESC
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction: Compter les appareils utilisant une version de config
CREATE OR REPLACE FUNCTION count_devices_with_config(p_config_version_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM public.devices
    WHERE current_config_version_id = p_config_version_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 8. Vues utiles
-- =====================================================

-- Vue: Résumé des configurations par modèle
CREATE OR REPLACE VIEW device_config_summary AS
SELECT
  dm.id AS model_id,
  dm.model_name,
  dm.manufacturer_id,
  m.name AS manufacturer_name,
  COUNT(dcv.id) AS total_versions,
  COUNT(dcv.id) FILTER (WHERE dcv.is_active = true) AS active_versions,
  COUNT(dcv.id) FILTER (WHERE dcv.is_stable = true) AS stable_versions,
  MAX(dcv.created_at) AS latest_version_date,
  (
    SELECT version FROM device_config_versions
    WHERE model_id = dm.id AND is_stable = true
    ORDER BY created_at DESC LIMIT 1
  ) AS latest_stable_version,
  (
    SELECT COUNT(*) FROM devices WHERE model_id = dm.id
  ) AS devices_count
FROM device_models dm
LEFT JOIN manufacturers m ON dm.manufacturer_id = m.id
LEFT JOIN device_config_versions dcv ON dm.id = dcv.model_id
GROUP BY dm.id, dm.model_name, dm.manufacturer_id, m.name;

-- =====================================================
-- 9. Commentaires pour documentation
-- =====================================================

COMMENT ON TABLE public.device_models IS 'Modèles/types d''appareils du fabricant';
COMMENT ON TABLE public.device_config_versions IS 'Versions de fichiers de configuration (.bin) avec versioning';
COMMENT ON TABLE public.device_config_deployments IS 'Historique des déploiements de configurations sur les appareils';

COMMENT ON COLUMN public.device_config_versions.file_hash IS 'SHA-256 hash du fichier pour vérification d''intégrité';
COMMENT ON COLUMN public.device_config_versions.is_stable IS 'Version marquée comme stable/production';
COMMENT ON COLUMN public.device_config_deployments.status IS 'pending, sending, sent, acknowledged, applied, failed, cancelled';
