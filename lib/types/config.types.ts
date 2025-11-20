// Types pour la gestion des configurations d'appareils

import { ConfigDeploymentStatus } from './database.types'

// Résumé de modèle (basé sur devices.model)
export interface DeviceModelSummary {
  model_name: string
  manufacturer_id: string
  manufacturer_name: string
  device_count: number
  config_versions_count: number
  last_config_upload: string | null
}

// Version de configuration (simplifié - utilise model_name au lieu de model_id)
export interface DeviceConfigVersion {
  id: string
  model_name: string // Changé de model_id à model_name
  manufacturer_id: string
  version: string
  version_name: string | null
  description: string | null
  changelog: string | null
  file_path: string
  file_name: string
  file_size: number | null
  file_hash: string | null
  config_metadata: Record<string, any>
  is_active: boolean
  is_stable: boolean
  is_deprecated: boolean
  deprecation_reason: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  // Relations
  devices_count?: number
}

// Déploiement de configuration
export interface DeviceConfigDeployment {
  id: string
  device_id: string
  config_version_id: string
  status: ConfigDeploymentStatus
  mqtt_topic: string | null
  mqtt_message_id: string | null
  deployment_result: string | null
  error_message: string | null
  device_response: Record<string, any> | null
  scheduled_at: string | null
  sent_at: string | null
  acknowledged_at: string | null
  applied_at: string | null
  failed_at: string | null
  deployed_by: string | null
  created_at: string
  updated_at: string
  metadata: Record<string, any>
  // Relations
  device?: {
    id: string
    name: string
    serial_number: string
    status: string
  }
  config_version?: DeviceConfigVersion
  deployer?: {
    id: string
    full_name: string | null
    email: string
  }
}

// Appareil avec sa configuration actuelle
export interface DeviceWithConfig {
  device_id: string
  serial_number: string
  model_name: string
  location_name: string | null
  current_config_version_id: string | null
  config_version: string | null
  config_version_name: string | null
  is_stable: boolean | null
}

// Formulaire d'upload de configuration (simplifié)
export interface UploadConfigVersionInput {
  model_name: string // Changé de model_id à model_name
  manufacturer_id: string
  version: string
  version_name?: string
  description?: string
  changelog?: string
  file: File
  is_stable?: boolean
  config_metadata?: Record<string, any>
}

// Formulaire de déploiement
export interface DeployConfigInput {
  device_id: string
  config_version_id: string
  scheduled_at?: string
}

// Statistiques de déploiement
export interface DeploymentStats {
  total: number
  pending: number
  sending: number
  sent: number
  acknowledged: number
  applied: number
  failed: number
  cancelled: number
}

// Noms des statuts pour affichage
export const DEPLOYMENT_STATUS_NAMES: Record<ConfigDeploymentStatus, string> = {
  pending: 'En attente',
  sending: 'Envoi en cours',
  sent: 'Envoyé',
  acknowledged: 'Accusé de réception',
  applied: 'Appliqué',
  failed: 'Échoué',
  cancelled: 'Annulé'
}

// Couleurs des statuts
export const DEPLOYMENT_STATUS_COLORS: Record<ConfigDeploymentStatus, string> = {
  pending: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  sending: 'text-blue-600 bg-blue-50 border-blue-200',
  sent: 'text-cyan-600 bg-cyan-50 border-cyan-200',
  acknowledged: 'text-indigo-600 bg-indigo-50 border-indigo-200',
  applied: 'text-green-600 bg-green-50 border-green-200',
  failed: 'text-red-600 bg-red-50 border-red-200',
  cancelled: 'text-gray-600 bg-gray-50 border-gray-200'
}

// Icônes des statuts
export const DEPLOYMENT_STATUS_ICONS: Record<ConfigDeploymentStatus, string> = {
  pending: '⏳',
  sending: '📤',
  sent: '✉️',
  acknowledged: '👁️',
  applied: '✅',
  failed: '❌',
  cancelled: '🚫'
}

// Validation de version (semantic versioning)
export function validateVersion(version: string): boolean {
  const semverRegex = /^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*))?(?:\+([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*))?$/
  return semverRegex.test(version)
}

// Comparer deux versions
export function compareVersions(v1: string, v2: string): number {
  const parts1 = v1.split('.').map(Number)
  const parts2 = v2.split('.').map(Number)

  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const part1 = parts1[i] || 0
    const part2 = parts2[i] || 0

    if (part1 > part2) return 1
    if (part1 < part2) return -1
  }

  return 0
}

// Calculer le hash SHA-256 d'un fichier
export async function calculateFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  return hashHex
}

// Formater la taille de fichier
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}
