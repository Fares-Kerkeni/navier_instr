export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = 'admin' | 'manufacturer' | 'laboratory'
export type DeviceStatus = 'active' | 'offline' | 'maintenance' | 'error'
export type AlertSeverity = 'info' | 'warning' | 'error' | 'critical'
export type EventType = 'connection' | 'disconnection' | 'measurement' | 'alert' | 'maintenance' | 'firmware_update' | 'config_change'
export type ConfigDeploymentStatus = 'pending' | 'sending' | 'sent' | 'acknowledged' | 'applied' | 'failed' | 'cancelled'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          role: UserRole
          avatar_url: string | null
          phone: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          role?: UserRole
          avatar_url?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          role?: UserRole
          avatar_url?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      manufacturers: {
        Row: {
          id: string
          name: string
          description: string | null
          logo_url: string | null
          contact_email: string | null
          contact_phone: string | null
          address: string | null
          website: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          logo_url?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          website?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          logo_url?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          website?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      laboratories: {
        Row: {
          id: string
          name: string
          description: string | null
          logo_url: string | null
          contact_email: string | null
          contact_phone: string | null
          address: string | null
          location: unknown | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          logo_url?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          location?: unknown | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          logo_url?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          location?: unknown | null
          created_at?: string
          updated_at?: string
        }
      }
      devices: {
        Row: {
          id: string
          serial_number: string
          name: string
          manufacturer_id: string
          laboratory_id: string | null
          group_id: string | null
          model: string | null
          firmware_version: string | null
          hardware_version: string | null
          status: DeviceStatus
          location: unknown | null
          address: string | null
          mqtt_client_id: string | null
          last_seen: string | null
          installation_date: string | null
          calibration_date: string | null
          next_calibration_date: string | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          serial_number: string
          name: string
          manufacturer_id: string
          laboratory_id?: string | null
          group_id?: string | null
          model?: string | null
          firmware_version?: string | null
          hardware_version?: string | null
          status?: DeviceStatus
          location?: unknown | null
          address?: string | null
          mqtt_client_id?: string | null
          last_seen?: string | null
          installation_date?: string | null
          calibration_date?: string | null
          next_calibration_date?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          serial_number?: string
          name?: string
          manufacturer_id?: string
          laboratory_id?: string | null
          group_id?: string | null
          model?: string | null
          firmware_version?: string | null
          hardware_version?: string | null
          status?: DeviceStatus
          location?: unknown | null
          address?: string | null
          mqtt_client_id?: string | null
          last_seen?: string | null
          installation_date?: string | null
          calibration_date?: string | null
          next_calibration_date?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
      }
      device_events: {
        Row: {
          id: string
          device_id: string
          event_type: EventType
          severity: AlertSeverity
          title: string
          description: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          device_id: string
          event_type: EventType
          severity?: AlertSeverity
          title: string
          description?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          device_id?: string
          event_type?: EventType
          severity?: AlertSeverity
          title?: string
          description?: string | null
          metadata?: Json
          created_at?: string
        }
      }
      measurements: {
        Row: {
          id: string
          device_id: string
          timestamp: string
          flow_rate: number | null
          temperature: number | null
          pressure: number | null
          humidity: number | null
          battery_level: number | null
          sampling_duration: number | null
          volume_sampled: number | null
          filter_pressure_drop: number | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          device_id: string
          timestamp?: string
          flow_rate?: number | null
          temperature?: number | null
          pressure?: number | null
          humidity?: number | null
          battery_level?: number | null
          sampling_duration?: number | null
          volume_sampled?: number | null
          filter_pressure_drop?: number | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          device_id?: string
          timestamp?: string
          flow_rate?: number | null
          temperature?: number | null
          pressure?: number | null
          humidity?: number | null
          battery_level?: number | null
          sampling_duration?: number | null
          volume_sampled?: number | null
          filter_pressure_drop?: number | null
          metadata?: Json
          created_at?: string
        }
      }
      alerts: {
        Row: {
          id: string
          device_id: string
          severity: AlertSeverity
          title: string
          message: string | null
          is_acknowledged: boolean
          acknowledged_by: string | null
          acknowledged_at: string | null
          resolved: boolean
          resolved_at: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          device_id: string
          severity: AlertSeverity
          title: string
          message?: string | null
          is_acknowledged?: boolean
          acknowledged_by?: string | null
          acknowledged_at?: string | null
          resolved?: boolean
          resolved_at?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          device_id?: string
          severity?: AlertSeverity
          title?: string
          message?: string | null
          is_acknowledged?: boolean
          acknowledged_by?: string | null
          acknowledged_at?: string | null
          resolved?: boolean
          resolved_at?: string | null
          metadata?: Json
          created_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          title: string
          message: string | null
          type: string
          link: string | null
          is_read: boolean
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          message?: string | null
          type: string
          link?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          message?: string | null
          type?: string
          link?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
        }
      }
      device_models: {
        Row: {
          id: string
          manufacturer_id: string
          model_name: string
          description: string | null
          hardware_version: string | null
          default_firmware_version: string | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          manufacturer_id: string
          model_name: string
          description?: string | null
          hardware_version?: string | null
          default_firmware_version?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          manufacturer_id?: string
          model_name?: string
          description?: string | null
          hardware_version?: string | null
          default_firmware_version?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
      }
      device_config_versions: {
        Row: {
          id: string
          model_id: string
          manufacturer_id: string
          version: string
          version_name: string | null
          description: string | null
          changelog: string | null
          file_path: string
          file_name: string
          file_size: number | null
          file_hash: string | null
          config_metadata: Json
          is_active: boolean
          is_stable: boolean
          is_deprecated: boolean
          deprecation_reason: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          model_id: string
          manufacturer_id: string
          version: string
          version_name?: string | null
          description?: string | null
          changelog?: string | null
          file_path: string
          file_name: string
          file_size?: number | null
          file_hash?: string | null
          config_metadata?: Json
          is_active?: boolean
          is_stable?: boolean
          is_deprecated?: boolean
          deprecation_reason?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          model_id?: string
          manufacturer_id?: string
          version?: string
          version_name?: string | null
          description?: string | null
          changelog?: string | null
          file_path?: string
          file_name?: string
          file_size?: number | null
          file_hash?: string | null
          config_metadata?: Json
          is_active?: boolean
          is_stable?: boolean
          is_deprecated?: boolean
          deprecation_reason?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      device_config_deployments: {
        Row: {
          id: string
          device_id: string
          config_version_id: string
          status: ConfigDeploymentStatus
          mqtt_topic: string | null
          mqtt_message_id: string | null
          deployment_result: string | null
          error_message: string | null
          device_response: Json | null
          scheduled_at: string | null
          sent_at: string | null
          acknowledged_at: string | null
          applied_at: string | null
          failed_at: string | null
          deployed_by: string | null
          created_at: string
          updated_at: string
          metadata: Json
        }
        Insert: {
          id?: string
          device_id: string
          config_version_id: string
          status?: ConfigDeploymentStatus
          mqtt_topic?: string | null
          mqtt_message_id?: string | null
          deployment_result?: string | null
          error_message?: string | null
          device_response?: Json | null
          scheduled_at?: string | null
          sent_at?: string | null
          acknowledged_at?: string | null
          applied_at?: string | null
          failed_at?: string | null
          deployed_by?: string | null
          created_at?: string
          updated_at?: string
          metadata?: Json
        }
        Update: {
          id?: string
          device_id?: string
          config_version_id?: string
          status?: ConfigDeploymentStatus
          mqtt_topic?: string | null
          mqtt_message_id?: string | null
          deployment_result?: string | null
          error_message?: string | null
          device_response?: Json | null
          scheduled_at?: string | null
          sent_at?: string | null
          acknowledged_at?: string | null
          applied_at?: string | null
          failed_at?: string | null
          deployed_by?: string | null
          created_at?: string
          updated_at?: string
          metadata?: Json
        }
      }
    }
  }
}
