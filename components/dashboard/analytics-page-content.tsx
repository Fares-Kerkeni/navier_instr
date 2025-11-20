'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { DeviceChart } from './device-chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type Profile = Database['public']['Tables']['profiles']['Row']

interface AnalyticsPageContentProps {
  user: User
  profile: Profile | null
}

const getMockData = () => {
  const data = []
  const baseTime = new Date('2024-11-06T00:00:00Z').getTime()

  for (let i = 0; i <= 24; i++) {
    const time = new Date(baseTime + i * 3600000)
    data.push({
      time: time.toISOString(),
      temperature: 20 + (Math.sin(i / 4) * 2) + 2,
      pressure: 1015 + (Math.cos(i / 3) * 5),
      flow_rate: 2.5 + (Math.sin(i / 5) * 0.5)
    })
  }
  return data
}

export function AnalyticsPageContent({ user, profile }: AnalyticsPageContentProps) {
  const [chartData] = useState(getMockData())

  return (
    <DashboardLayout user={user} profile={profile} currentPage="analytics">
      <div className="p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Analyses</h2>
          <p className="text-gray-600 mt-1">Visualisation et analyse des données collectées</p>
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 gap-6 mb-8">
          <DeviceChart
            data={chartData}
            title="Mesures sur 24 heures"
            description="Évolution des paramètres de prélèvement"
          />
        </div>

        {/* Statistiques détaillées */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Température Moyenne</CardTitle>
              <CardDescription>Dernières 24 heures</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-red-600">22.5°C</p>
              <p className="text-sm text-gray-500 mt-2">
                Min: 20.2°C | Max: 24.8°C
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pression Moyenne</CardTitle>
              <CardDescription>Dernières 24 heures</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-blue-600">1015 hPa</p>
              <p className="text-sm text-gray-500 mt-2">
                Min: 1010 hPa | Max: 1020 hPa
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Débit Moyen</CardTitle>
              <CardDescription>Dernières 24 heures</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-green-600">2.5 L/min</p>
              <p className="text-sm text-gray-500 mt-2">
                Min: 2.0 L/min | Max: 3.0 L/min
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
