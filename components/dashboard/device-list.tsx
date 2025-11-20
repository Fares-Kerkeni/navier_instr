'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface Device {
  id: string
  name: string
  serial_number: string
  status: 'active' | 'offline' | 'maintenance' | 'error'
  location?: string
  battery_level?: number
  last_seen?: string
}

interface DeviceListProps {
  devices: Device[]
}

export function DeviceList({ devices }: DeviceListProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'offline':
        return 'bg-gray-100 text-gray-800'
      case 'maintenance':
        return 'bg-orange-100 text-orange-800'
      case 'error':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-blue-100 text-blue-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Actif'
      case 'offline':
        return 'Hors ligne'
      case 'maintenance':
        return 'Maintenance'
      case 'error':
        return 'Erreur'
      default:
        return status
    }
  }

  const getBatteryColor = (level?: number) => {
    if (!level) return 'text-gray-400'
    if (level > 50) return 'text-green-600'
    if (level > 20) return 'text-orange-600'
    return 'text-red-600'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Liste des Appareils</CardTitle>
        <CardDescription>
          {devices.length} appareil{devices.length > 1 ? 's' : ''} enregistré{devices.length > 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {devices.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>Aucun appareil enregistré</p>
            <p className="text-sm mt-2">Ajoutez votre premier appareil pour commencer</p>
          </div>
        ) : (
          <div className="space-y-3">
            {devices.map((device) => (
              <div
                key={device.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-gray-900">{device.name}</h3>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(device.status)}`}
                    >
                      {getStatusText(device.status)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">N° de série: {device.serial_number}</p>
                  {device.location && (
                    <p className="text-sm text-gray-500">📍 {device.location}</p>
                  )}
                </div>

                <div className="flex items-center gap-6">
                  {device.battery_level !== undefined && (
                    <div className="text-center">
                      <p className={`text-2xl font-bold ${getBatteryColor(device.battery_level)}`}>
                        {device.battery_level}%
                      </p>
                      <p className="text-xs text-gray-500">Batterie</p>
                    </div>
                  )}

                  {device.last_seen && (
                    <div className="text-right">
                      <p className="text-sm text-gray-900">
                        {new Date(device.last_seen).toLocaleDateString('fr-FR')}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(device.last_seen).toLocaleTimeString('fr-FR')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
