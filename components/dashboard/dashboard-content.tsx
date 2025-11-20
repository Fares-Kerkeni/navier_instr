'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { DeviceMap } from './device-map'
import { DeviceChart } from './device-chart'
import { DeviceList } from './device-list'

type Profile = Database['public']['Tables']['profiles']['Row']

interface DashboardContentProps {
  user: User
  profile: Profile | null
}

// Données de test pour la démo - Dates fixes pour éviter les erreurs d'hydratation
const mockDevices = [
  {
    id: '1',
    name: 'Appareil Paris 01',
    serial_number: 'SN-2024-001',
    status: 'active' as const,
    latitude: 48.8566,
    longitude: 2.3522,
    location: 'Paris, France',
    battery_level: 87,
    last_seen: '2024-11-06T14:45:00Z'
  },
  {
    id: '2',
    name: 'Appareil Lyon 02',
    serial_number: 'SN-2024-002',
    status: 'active' as const,
    latitude: 45.7640,
    longitude: 4.8357,
    location: 'Lyon, France',
    battery_level: 92,
    last_seen: '2024-11-06T14:30:00Z'
  },
  {
    id: '3',
    name: 'Appareil Marseille 03',
    serial_number: 'SN-2024-003',
    status: 'maintenance' as const,
    latitude: 43.2965,
    longitude: 5.3698,
    location: 'Marseille, France',
    battery_level: 45,
    last_seen: '2024-11-06T13:45:00Z'
  },
  {
    id: '4',
    name: 'Appareil Toulouse 04',
    serial_number: 'SN-2024-004',
    status: 'offline' as const,
    latitude: 43.6047,
    longitude: 1.4442,
    location: 'Toulouse, France',
    battery_level: 12,
    last_seen: '2024-11-05T14:45:00Z'
  },
  {
    id: '5',
    name: 'Appareil Nice 05',
    serial_number: 'SN-2024-005',
    status: 'active' as const,
    latitude: 43.7102,
    longitude: 7.2620,
    location: 'Nice, France',
    battery_level: 78,
    last_seen: '2024-11-06T14:35:00Z'
  }
]

// Données de test pour les graphiques - Valeurs fixes
const getMockData = () => {
  const data = []
  const baseTime = new Date('2024-11-06T00:00:00Z').getTime()

  for (let i = 0; i <= 24; i++) {
    const time = new Date(baseTime + i * 3600000)
    // Utiliser des valeurs fixes basées sur l'index pour éviter Math.random()
    data.push({
      time: time.toISOString(),
      temperature: 20 + (Math.sin(i / 4) * 2) + 2,
      pressure: 1015 + (Math.cos(i / 3) * 5),
      flow_rate: 2.5 + (Math.sin(i / 5) * 0.5)
    })
  }
  return data
}

export function DashboardContent({ user, profile }: DashboardContentProps) {
  const [chartData] = useState(getMockData())

  // Calculer les statistiques
  const activeDevices = mockDevices.filter(d => d.status === 'active').length
  const offlineDevices = mockDevices.filter(d => d.status === 'offline').length
  const maintenanceDevices = mockDevices.filter(d => d.status === 'maintenance').length
  const totalMeasurements = chartData.length * mockDevices.length

  return (
    <DashboardLayout user={user} profile={profile} currentPage="dashboard">
      <div className="p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Tableau de bord</h2>
            <p className="text-gray-600 mt-1">Vue d'ensemble de vos appareils et données en temps réel</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="border-l-4 border-l-green-500">
              <CardHeader>
                <CardDescription>Appareils actifs</CardDescription>
                <CardTitle className="text-3xl text-green-600">{activeDevices}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-green-600">
                  ✓ {Math.round((activeDevices / mockDevices.length) * 100)}% de la flotte
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-gray-400">
              <CardHeader>
                <CardDescription>Appareils hors ligne</CardDescription>
                <CardTitle className="text-3xl text-gray-600">{offlineDevices}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-gray-500">
                  {offlineDevices === 0 ? '✓ Tous en ligne' : '⚠ Nécessite attention'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-orange-500">
              <CardHeader>
                <CardDescription>En maintenance</CardDescription>
                <CardTitle className="text-3xl text-orange-600">{maintenanceDevices}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-orange-600">
                  {maintenanceDevices === 0 ? '✓ Aucune maintenance' : '🔧 Maintenance en cours'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-blue-500">
              <CardHeader>
                <CardDescription>Mesures collectées</CardDescription>
                <CardTitle className="text-3xl text-blue-600">{totalMeasurements}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-blue-600">📊 Dernières 24 heures</p>
              </CardContent>
            </Card>
          </div>

          {/* Carte et Graphique */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
            <DeviceMap devices={mockDevices} />
            <DeviceChart data={chartData} />
          </div>

          {/* Liste des appareils */}
          <div className="mb-8">
            <DeviceList devices={mockDevices} />
          </div>

          {/* Activité récente */}
          <Card>
            <CardHeader>
              <CardTitle>Activité récente</CardTitle>
              <CardDescription>Derniers événements de vos appareils</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  {
                    device: 'Appareil Paris 01',
                    event: 'Échantillonnage terminé',
                    time: '2 minutes',
                    type: 'success'
                  },
                  {
                    device: 'Appareil Lyon 02',
                    event: 'Données transmises',
                    time: '15 minutes',
                    type: 'info'
                  },
                  {
                    device: 'Appareil Marseille 03',
                    event: 'Maintenance planifiée',
                    time: '1 heure',
                    type: 'warning'
                  },
                  {
                    device: 'Appareil Nice 05',
                    event: 'Calibration effectuée',
                    time: '2 heures',
                    type: 'success'
                  },
                  {
                    device: 'Appareil Toulouse 04',
                    event: 'Connexion perdue',
                    time: '1 jour',
                    type: 'error'
                  }
                ].map((activity, index) => (
                  <div key={index} className="flex items-center gap-4 p-3 border rounded-lg hover:bg-gray-50">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        activity.type === 'success'
                          ? 'bg-green-500'
                          : activity.type === 'warning'
                          ? 'bg-orange-500'
                          : activity.type === 'error'
                          ? 'bg-red-500'
                          : 'bg-blue-500'
                      }`}
                    ></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{activity.device}</p>
                      <p className="text-xs text-gray-500">{activity.event}</p>
                    </div>
                    <p className="text-xs text-gray-400">Il y a {activity.time}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
    </DashboardLayout>
  )
}
