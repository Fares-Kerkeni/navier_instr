'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type Profile = Database['public']['Tables']['profiles']['Row']

interface AlertsPageContentProps {
  user: User
  profile: Profile | null
}

const mockAlerts = [
  {
    id: '1',
    device: 'Appareil Toulouse 04',
    severity: 'critical' as const,
    title: 'Appareil hors ligne',
    message: 'Aucune communication depuis 24 heures',
    created_at: '2024-11-05T14:45:00Z',
    resolved: false
  },
  {
    id: '2',
    device: 'Appareil Marseille 03',
    severity: 'warning' as const,
    title: 'Batterie faible',
    message: 'Niveau de batterie à 45%',
    created_at: '2024-11-06T13:00:00Z',
    resolved: false
  },
  {
    id: '3',
    device: 'Appareil Paris 01',
    severity: 'info' as const,
    title: 'Maintenance programmée',
    message: 'Calibration prévue dans 7 jours',
    created_at: '2024-11-06T10:00:00Z',
    resolved: false
  }
]

export function AlertsPageContent({ user, profile }: AlertsPageContentProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200'
      case 'error': return 'bg-red-100 text-red-800 border-red-200'
      case 'warning': return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return '🔴'
      case 'error': return '❌'
      case 'warning': return '⚠️'
      case 'info': return 'ℹ️'
      default: return '📋'
    }
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="alerts">
      <div className="p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Alertes</h2>
          <p className="text-gray-600 mt-1">Gestion des alertes et notifications</p>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-l-4 border-l-red-500">
            <CardHeader>
              <CardDescription>Critiques</CardDescription>
              <CardTitle className="text-3xl text-red-600">1</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-l-4 border-l-orange-500">
            <CardHeader>
              <CardDescription>Avertissements</CardDescription>
              <CardTitle className="text-3xl text-orange-600">1</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader>
              <CardDescription>Informations</CardDescription>
              <CardTitle className="text-3xl text-blue-600">1</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardHeader>
              <CardDescription>Résolues</CardDescription>
              <CardTitle className="text-3xl text-green-600">0</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Liste des alertes */}
        <Card>
          <CardHeader>
            <CardTitle>Alertes Actives</CardTitle>
            <CardDescription>Alertes nécessitant votre attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 border-l-4 rounded-lg ${getSeverityColor(alert.severity)}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{getSeverityIcon(alert.severity)}</span>
                        <h3 className="font-bold text-lg">{alert.title}</h3>
                      </div>
                      <p className="text-sm mb-2">{alert.message}</p>
                      <div className="flex items-center gap-4 text-xs">
                        <span>📱 {alert.device}</span>
                        <span>🕒 {new Date(alert.created_at).toLocaleString('fr-FR')}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-3 py-1 bg-white border rounded hover:bg-gray-50 text-sm">
                        Résoudre
                      </button>
                      <button className="px-3 py-1 bg-white border rounded hover:bg-gray-50 text-sm">
                        Détails
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
