'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row']
type Sample = Database['public']['Tables']['samples']['Row'] & {
  device?: { id: string; name: string; serial_number: string } | null
}
type Alert = Database['public']['Tables']['alerts']['Row'] & {
  device?: { id: string; name: string; serial_number: string } | null
}
type Laboratory = {
  id: string
  name: string
  description?: string
}
type AccessCode = {
  id: string
  code: string
  expires_at: string
  used_at: string
}

interface ManufacturerTempAccessPageProps {
  user: User
  profile: Profile | null
  laboratory: Laboratory
  accessCode: AccessCode
  devices: Device[]
  samples: Sample[]
  alerts: Alert[]
}

export function ManufacturerTempAccessPage({
  user,
  profile,
  laboratory,
  accessCode,
  devices,
  samples,
  alerts
}: ManufacturerTempAccessPageProps) {
  const [timeRemaining, setTimeRemaining] = useState('')
  const router = useRouter()

  useEffect(() => {
    const calculateTimeRemaining = () => {
      const expiresAt = new Date(accessCode.expires_at)
      const now = new Date()
      const diff = expiresAt.getTime() - now.getTime()

      if (diff <= 0) {
        router.push('/dashboard/manufacturer?error=access_expired')
        return
      }

      const minutes = Math.floor(diff / 60000)
      const seconds = Math.floor((diff % 60000) / 1000)
      setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`)
    }

    calculateTimeRemaining()
    const interval = setInterval(calculateTimeRemaining, 1000)

    return () => clearInterval(interval)
  }, [accessCode.expires_at, router])

  const stats = {
    devices: devices.length,
    devicesOnline: devices.filter(d => d.status === 'active').length,
    samples: samples.length,
    alerts: alerts.filter(a => !a.is_resolved).length
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer">
      <div className="p-8">
        {/* Header avec Timer */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                🔑 Accès Temporaire
                <span className="text-sm font-normal px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-100 rounded-full">
                  {laboratory.name}
                </span>
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Interface laboratoire (lecture seule)
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Temps restant</p>
              <p className="text-3xl font-mono font-bold text-orange-600 dark:text-orange-400">
                {timeRemaining}
              </p>
            </div>
          </div>

          {/* Avertissement */}
          <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <span className="text-orange-500 dark:text-orange-400 text-xl">⚠️</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-orange-900 dark:text-orange-100">
                  Accès temporaire actif
                </p>
                <p className="text-xs text-orange-700 dark:text-orange-200 mt-1">
                  Vous avez un accès en <strong>lecture seule</strong> à ce laboratoire. Cet accès expirera automatiquement dans {timeRemaining}. Vous ne pouvez pas modifier les données ou effectuer d'actions.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium dark:text-gray-200">Appareils</CardTitle>
              <span className="text-2xl">📱</span>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.devices}</div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {stats.devicesOnline} en ligne
              </p>
            </CardContent>
          </Card>

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium dark:text-gray-200">Échantillons</CardTitle>
              <span className="text-2xl">🧪</span>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.samples}</div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Récents
              </p>
            </CardContent>
          </Card>

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium dark:text-gray-200">Alertes</CardTitle>
              <span className="text-2xl">⚠️</span>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.alerts}</div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Non résolues
              </p>
            </CardContent>
          </Card>

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium dark:text-gray-200">Code</CardTitle>
              <span className="text-2xl">🔑</span>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-mono font-bold text-gray-900 dark:text-white">{accessCode.code}</div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Accès temporaire
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Liste des Appareils */}
        <Card className="mb-6 dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">Appareils du Laboratoire</CardTitle>
            <CardDescription className="dark:text-gray-400">
              {devices.length} appareil{devices.length > 1 ? 's' : ''} assigné{devices.length > 1 ? 's' : ''} à ce laboratoire
            </CardDescription>
          </CardHeader>
          <CardContent>
            {devices.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400 py-8">Aucun appareil</p>
            ) : (
              <div className="space-y-3">
                {devices.map((device) => (
                  <div
                    key={device.id}
                    className="p-4 border dark:border-gray-700 rounded-lg flex items-center justify-between"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white">{device.name || device.serial_number}</h3>
                        <span className={`px-2 py-1 text-xs rounded ${
                          device.status === 'active'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200'
                        }`}>
                          {device.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <div>
                          <span className="font-medium">N° Série:</span> {device.serial_number}
                        </div>
                        <div>
                          <span className="font-medium">Modèle:</span> {device.model || 'N/A'}
                        </div>
                        {device.battery_level && (
                          <div>
                            <span className="font-medium">Batterie:</span> {device.battery_level}%
                          </div>
                        )}
                        {device.firmware_version && (
                          <div>
                            <span className="font-medium">Firmware:</span> {device.firmware_version}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Échantillons Récents */}
        <Card className="mb-6 dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">Échantillons Récents</CardTitle>
            <CardDescription className="dark:text-gray-400">
              Derniers prélèvements effectués par les appareils
            </CardDescription>
          </CardHeader>
          <CardContent>
            {samples.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400 py-8">Aucun échantillon</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b dark:border-gray-700">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">Date</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">Appareil</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">Type</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {samples.slice(0, 10).map((sample) => (
                      <tr key={sample.id} className="border-b dark:border-gray-700">
                        <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                          {new Date(sample.sampled_at).toLocaleString('fr-FR')}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                          {sample.device?.name || sample.device?.serial_number || 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                          {sample.sample_type || 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          <span className={`px-2 py-1 rounded text-xs ${
                            sample.status === 'completed'
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                              : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200'
                          }`}>
                            {sample.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Alertes */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">Alertes Actives</CardTitle>
            <CardDescription className="dark:text-gray-400">
              Alertes en cours pour ce laboratoire
            </CardDescription>
          </CardHeader>
          <CardContent>
            {alerts.filter(a => !a.is_resolved).length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400 py-8">Aucune alerte active</p>
            ) : (
              <div className="space-y-3">
                {alerts.filter(a => !a.is_resolved).map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 border rounded-lg ${
                      alert.severity === 'critical'
                        ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20'
                        : alert.severity === 'high'
                        ? 'border-orange-300 dark:border-orange-700 bg-orange-50 dark:bg-orange-900/20'
                        : 'border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-1 text-xs rounded font-medium ${
                            alert.severity === 'critical'
                              ? 'bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-100'
                              : alert.severity === 'high'
                              ? 'bg-orange-200 dark:bg-orange-800 text-orange-900 dark:text-orange-100'
                              : 'bg-yellow-200 dark:bg-yellow-800 text-yellow-900 dark:text-yellow-100'
                          }`}>
                            {alert.severity}
                          </span>
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {alert.device?.name || alert.device?.serial_number}
                          </span>
                        </div>
                        <p className="text-gray-900 dark:text-white font-medium">{alert.message}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {new Date(alert.created_at).toLocaleString('fr-FR')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
