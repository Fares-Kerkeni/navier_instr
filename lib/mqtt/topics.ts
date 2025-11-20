export const MQTT_TOPICS = {
  // Device data topics
  deviceData: (deviceId: string) => `devices/${deviceId}/data`,
  deviceStatus: (deviceId: string) => `devices/${deviceId}/status`,
  deviceEvents: (deviceId: string) => `devices/${deviceId}/events`,
  deviceAlerts: (deviceId: string) => `devices/${deviceId}/alerts`,

  // Command topics
  deviceCommands: (deviceId: string) => `devices/${deviceId}/commands`,
  deviceConfig: (deviceId: string) => `devices/${deviceId}/config`,
  deviceFirmware: (deviceId: string) => `devices/${deviceId}/firmware`,

  // Wildcard topics
  allDevices: 'devices/#',
  allDeviceData: 'devices/+/data',
  allDeviceStatus: 'devices/+/status',
  allDeviceEvents: 'devices/+/events',
  allDeviceAlerts: 'devices/+/alerts',
}

export interface DeviceDataPayload {
  timestamp: string
  flow_rate?: number
  temperature?: number
  pressure?: number
  humidity?: number
  battery_level?: number
  sampling_duration?: number
  volume_sampled?: number
  filter_pressure_drop?: number
}

export interface DeviceStatusPayload {
  status: 'active' | 'offline' | 'maintenance' | 'error'
  timestamp: string
  firmware_version?: string
  location?: {
    latitude: number
    longitude: number
  }
}

export interface DeviceEventPayload {
  event_type: 'connection' | 'disconnection' | 'measurement' | 'alert' | 'maintenance' | 'firmware_update' | 'config_change'
  severity: 'info' | 'warning' | 'error' | 'critical'
  title: string
  description?: string
  timestamp: string
}

export interface DeviceAlertPayload {
  severity: 'info' | 'warning' | 'error' | 'critical'
  title: string
  message?: string
  timestamp: string
}

export interface DeviceCommandPayload {
  command: 'restart' | 'update_config' | 'update_firmware' | 'start_sampling' | 'stop_sampling' | 'calibrate'
  parameters?: Record<string, any>
  timestamp: string
}
