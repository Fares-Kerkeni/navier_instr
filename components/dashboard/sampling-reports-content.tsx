'use client'

import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { FileText, Download, Filter, Calendar, CheckCircle, XCircle, Clock, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useState } from 'react'

type Profile = Database['public']['Tables']['profiles']['Row']
type SamplingReport = Database['public']['Tables']['sampling_reports']['Row'] & {
  device?: {
    id: string
    name: string
    serial_number: string
  }
  user?: {
    id: string
    full_name: string
    email: string
  }
}

interface SamplingReportsContentProps {
  user: User
  profile: Profile | null
  reports: SamplingReport[]
}

export function SamplingReportsContent({ user, profile, reports }: SamplingReportsContentProps) {
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid': return 'bg-green-500/10 text-green-400 border-green-500/20'
      case 'invalid': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'pending': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'cancelled': return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid': return <CheckCircle className="h-4 w-4" />
      case 'invalid': return <XCircle className="h-4 w-4" />
      case 'pending': return <Clock className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const filteredReports = filterStatus === 'all'
    ? reports
    : reports.filter(r => r.status === filterStatus)

  const validReports = reports.filter(r => r.status === 'valid')
  const pendingReports = reports.filter(r => r.status === 'pending')
  const invalidReports = reports.filter(r => r.status === 'invalid')

  const avgDuration = reports.length > 0
    ? reports.reduce((acc, r) => {
        if (r.end_time && r.start_time) {
          const duration = new Date(r.end_time).getTime() - new Date(r.start_time).getTime()
          return acc + duration
        }
        return acc
      }, 0) / reports.filter(r => r.end_time && r.start_time).length
    : 0

  const avgDurationHours = avgDuration > 0 ? (avgDuration / (1000 * 60 * 60)).toFixed(1) : '0'

  return (
    <DashboardLayout user={user} profile={profile} currentPage="reports">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Rapports d'Échantillonnage</h1>
            <p className="text-lg text-muted-foreground">
              Consultez et gérez tous vos rapports conformes NF X 43-050
            </p>
          </div>
        </div>

        {/* KPIs Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Rapports</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{reports.length}</div>
              <p className="text-xs text-muted-foreground">
                {reports.length === 0 ? 'Aucun rapport' : `${reports.length} rapport${reports.length > 1 ? 's' : ''}`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rapports Validés</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">{validReports.length}</div>
              <p className="text-xs text-muted-foreground">
                {validReports.length === 0 ? 'Aucun validé' : 'Conformes'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En Attente</CardTitle>
              <Clock className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-400">{pendingReports.length}</div>
              <p className="text-xs text-muted-foreground">
                {pendingReports.length === 0 ? 'Aucun en attente' : 'À valider'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Durée Moyenne</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgDurationHours}h</div>
              <p className="text-xs text-muted-foreground">
                Par échantillonnage
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filtres */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Filtres</CardTitle>
              <Filter className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={filterStatus === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('all')}
              >
                Tous ({reports.length})
              </Button>
              <Button
                variant={filterStatus === 'valid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('valid')}
              >
                Validés ({validReports.length})
              </Button>
              <Button
                variant={filterStatus === 'pending' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('pending')}
              >
                En attente ({pendingReports.length})
              </Button>
              <Button
                variant={filterStatus === 'invalid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('invalid')}
              >
                Invalides ({invalidReports.length})
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Liste des rapports */}
        {filteredReports.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Aucun rapport trouvé</h3>
              <p className="text-muted-foreground text-center">
                {filterStatus === 'all'
                  ? "Aucun rapport d'échantillonnage n'a encore été créé"
                  : `Aucun rapport avec le statut "${filterStatus}"`
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredReports.map((report) => (
              <Card key={report.id} className="hover:bg-accent transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-3">
                        <CardTitle className="text-lg">
                          Rapport #{report.report_number || report.id.slice(0, 8)}
                        </CardTitle>
                        <Badge className={getStatusColor(report.status)}>
                          <span className="flex items-center gap-1">
                            {getStatusIcon(report.status)}
                            {report.status}
                          </span>
                        </Badge>
                      </div>
                      {report.device && (
                        <CardDescription>
                          Appareil: {report.device.name} ({report.device.serial_number})
                        </CardDescription>
                      )}
                    </div>
                    <Button size="sm" variant="outline">
                      <Download className="h-4 w-4 mr-2" />
                      Télécharger
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Date de début
                      </p>
                      <p className="font-medium">
                        {new Date(report.start_time).toLocaleString('fr-FR', {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Date de fin
                      </p>
                      <p className="font-medium">
                        {report.end_time ? new Date(report.end_time).toLocaleString('fr-FR', {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        }) : 'En cours'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Durée</p>
                      <p className="font-medium">
                        {report.end_time && report.start_time ? (
                          `${((new Date(report.end_time).getTime() - new Date(report.start_time).getTime()) / (1000 * 60 * 60)).toFixed(1)}h`
                        ) : 'En cours'}
                      </p>
                    </div>
                  </div>

                  {report.sampling_location && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Lieu d'échantillonnage</p>
                      <p className="font-medium">{report.sampling_location}</p>
                    </div>
                  )}

                  {report.environmental_conditions && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Conditions environnementales</p>
                      <div className="flex gap-4 text-sm">
                        {(report.environmental_conditions as any).temperature && (
                          <span>Temp: {(report.environmental_conditions as any).temperature}°C</span>
                        )}
                        {(report.environmental_conditions as any).humidity && (
                          <span>Humidité: {(report.environmental_conditions as any).humidity}%</span>
                        )}
                        {(report.environmental_conditions as any).pressure && (
                          <span>Pression: {(report.environmental_conditions as any).pressure} hPa</span>
                        )}
                      </div>
                    </div>
                  )}

                  {report.user && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Créé par</p>
                      <p className="font-medium">{report.user.full_name || report.user.email}</p>
                    </div>
                  )}

                  {report.notes && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Notes</p>
                      <p className="text-sm">{report.notes}</p>
                    </div>
                  )}

                  {report.nf_x_43_050_compliant !== null && (
                    <div className="flex items-center gap-2 pt-2 border-t">
                      {report.nf_x_43_050_compliant ? (
                        <Badge className="bg-green-500/10 text-green-400 border-green-500/20">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Conforme NF X 43-050
                        </Badge>
                      ) : (
                        <Badge className="bg-red-500/10 text-red-400 border-red-500/20">
                          <XCircle className="h-3 w-3 mr-1" />
                          Non conforme NF X 43-050
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
