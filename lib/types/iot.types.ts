// Types pour les données IoT conforme NF X 43-050 (2024)

// Types d'alerte
export type AlertType =
  | 't-h'  // Temperature high
  | 't-l'  // Temperature low
  | 'bph'  // Back pressure high
  | 'bpl'  // Back pressure low
  | 'h-h'  // Humidity high
  | 'h-l'  // Humidity low
  | 'aph'  // Atmospheric pressure high
  | 'apl'  // Atmospheric pressure low
  | 'f-h'  // Flow high
  | 'f-l'  // Flow low
  | 'lb'   // Low battery
  | 'sv-h' // Service limits exceeded
  | 'fd'   // Fall down
  | 'mv-l' // Movement low
  | 'sv-r' // Service reminder
  | 'rf'   // Restart after fault

export type AlertSeverity = 'crt' | 'n-crt'

export type SamplingStatus = 'In' | 'Comp' | 'Canc'

export type StrategyType = 'Client' | 'Other'

export type LocationType = 'In' | 'Out'

export type PurposeType = 'Diag' | 'Base' | 'Comp' | 'Other'

export type AsbestosSource = 'Delib' | 'Nat' | 'No'

// Télémétrie
export interface DeviceTelemetry {
  id: string
  device_id: string
  ts: number // Unix timestamp en millisecondes
  received_at: string
  temperature?: number
  pressure?: number
  humidity?: number
  flow_rate?: number
  back_pressure?: number
  battery_level?: number
  latitude?: number
  longitude?: number
  metadata?: Record<string, any>
  created_at: string
}

// Alerte
export interface DeviceAlert {
  id: string
  device_id: string
  alert_type: AlertType
  severity: AlertSeverity
  value?: number
  ts: number
  latitude?: number
  longitude?: number
  state?: string
  details?: string
  is_acknowledged: boolean
  acknowledged_by?: string
  acknowledged_at?: string
  is_resolved: boolean
  resolved_at?: string
  created_at: string
  device?: {
    id: string
    name: string
    serial_number: string
  }
}

// Rapport d'échantillonnage
export interface SamplingReport {
  id: string
  device_id: string
  sample_id: string
  sampling_date: string
  status: SamplingStatus
  strategy_type: StrategyType
  case_number?: string
  organization: string
  technician_signature?: string
  address: string
  building_floor?: string
  gps_coordinates?: { x: number; y: number }
  location_type: LocationType
  purpose_type: PurposeType
  sampling_device: string
  flow_rate_initial: number
  flow_rate_final: number
  flow_rate_avg: number
  total_volume: number
  resuspension_performed: boolean
  resuspension_desc?: string
  continuous_resuspension?: boolean
  resumption_duration?: number
  special_conditions?: string
  asbestos_source: AsbestosSource
  asbestos_details?: string
  temperature: number
  pressure: number
  humidity: number
  wind_direction?: string
  wind_speed?: number
  precipitation?: boolean
  media_attachment?: string
  checks_substrate: boolean
  checks_flow: boolean
  report_signature?: string
  report_pdf_status?: string
  report_pdf_url?: string
  raw_json?: Record<string, any>
  sampling_started_at?: string
  sampling_ended_at?: string
  created_at: string
  updated_at: string
  device?: {
    id: string
    name: string
    serial_number: string
  }
}

// Configuration appareil
export interface DeviceConfig {
  id: string
  device_id: string
  temp_limit_high?: number
  temp_limit_low?: number
  back_pressure_limit_high?: number
  back_pressure_limit_low?: number
  humidity_limit_high?: number
  humidity_limit_low?: number
  atm_pressure_limit_high?: number
  atm_pressure_limit_low?: number
  flow_limit_high?: number
  flow_limit_low?: number
  alerts_enabled: boolean
  critical_alerts_disable_device: boolean
  sampling_interval: number
  telemetry_interval: number
  config_json?: Record<string, any>
  is_active: boolean
  applied_at?: string
  acknowledged_by_device: boolean
  created_at: string
  updated_at: string
}

// Compteurs de service
export interface DeviceServiceCounters {
  id: string
  device_id: string
  total_hours: number
  total_volume: number
  sampling_count: number
  last_service_date?: string
  next_service_date?: string
  service_hours_limit: number
  service_alert_enabled: boolean
  service_reminder_hours: number
  updated_at: string
}

// Log d'erreur
export interface DeviceErrorLog {
  id: string
  device_id: string
  error_code?: string
  error_message: string
  severity: AlertSeverity
  ts?: number
  context?: Record<string, any>
  latitude?: number
  longitude?: number
  created_at: string
}

// Noms des alertes pour l'affichage
export const ALERT_NAMES: Record<AlertType, string> = {
  't-h': 'Température haute',
  't-l': 'Température basse',
  'bph': 'Contre-pression haute',
  'bpl': 'Contre-pression basse',
  'h-h': 'Humidité haute',
  'h-l': 'Humidité basse',
  'aph': 'Pression atmosphérique haute',
  'apl': 'Pression atmosphérique basse',
  'f-h': 'Débit haut',
  'f-l': 'Débit bas',
  'lb': 'Batterie faible',
  'sv-h': 'Limite de service dépassée',
  'fd': 'Chute détectée',
  'mv-l': 'Mouvement faible',
  'sv-r': 'Rappel de maintenance',
  'rf': 'Redémarrage après erreur'
}

// Icônes pour les alertes
export const ALERT_ICONS: Record<AlertType, string> = {
  't-h': '🌡️',
  't-l': '❄️',
  'bph': '⬆️',
  'bpl': '⬇️',
  'h-h': '💧',
  'h-l': '🏜️',
  'aph': '📈',
  'apl': '📉',
  'f-h': '💨',
  'f-l': '🌫️',
  'lb': '🔋',
  'sv-h': '⚠️',
  'fd': '⚡',
  'mv-l': '🔇',
  'sv-r': '🔧',
  'rf': '🔄'
}

// Statuts d'échantillonnage
export const SAMPLING_STATUS_NAMES: Record<SamplingStatus, string> = {
  'In': 'En cours',
  'Comp': 'Complété',
  'Canc': 'Annulé'
}

// Types de stratégie
export const STRATEGY_TYPE_NAMES: Record<StrategyType, string> = {
  'Client': 'Client',
  'Other': 'Autre'
}

// Types de localisation
export const LOCATION_TYPE_NAMES: Record<LocationType, string> = {
  'In': 'Intérieur',
  'Out': 'Extérieur'
}

// Types d'objectif
export const PURPOSE_TYPE_NAMES: Record<PurposeType, string> = {
  'Diag': 'Diagnostic',
  'Base': 'Base',
  'Comp': 'Complet',
  'Other': 'Autre'
}

// Sources d'amiante
export const ASBESTOS_SOURCE_NAMES: Record<AsbestosSource, string> = {
  'Delib': 'Délibéré',
  'Nat': 'Naturel',
  'No': 'Non'
}
