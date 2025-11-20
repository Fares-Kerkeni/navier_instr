'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { AlertTriangle, CheckCircle, Clock, Filter, TrendingUp, XCircle, Info, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Profile = Database['public']['Tables']['profiles']['Row']
type Alert = Database['public']['Tables']['alerts']['Row'] & {
  device?: {
    id: string
    name: string
    serial_number: string
    status: string
  } | null
}

interface ModernAlertsContentProps {
  user: User
  profile: Profile | null
  alerts: Alert[]
}

export function ModernAlertsContent({ user, profile, alerts: initialAlerts }: ModernAlertsContentProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)

  const handleAcknowledge = async (alertId: string) => {
    setLoading(true)
    try {
      const { error } = await supabase
        .from('alerts')
        .update({
          is_acknowledged: true,
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', alertId)

      if (!error) {
        router.refresh()
      }
    } catch (err) {
      console.error('Erreur acquittement:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleResolve = async (alertId: string) => {
    setLoading(true)
    try {
      const { error } = await supabase
        .from('alerts')
        .update({
          resolved: true,
          resolved_at: new Date().toISOString()
        })
        .eq('id', alertId)

      if (!error) {
        router.refresh()
      }
    } catch (err) {
      console.error('Erreur résolution:', err)
    } finally {
      setLoading(false)
    }
  }

  // Filtrer les alertes par sévérité
  const criticalAlerts = initialAlerts.filter(a => a.severity === 'critical' && !a.resolved)
  const warningAlerts = initialAlerts.filter(a => a.severity === 'warning' && !a.resolved)
  const infoAlerts = initialAlerts.filter(a => a.severity === 'info' && !a.resolved)
  const resolvedAlerts = initialAlerts.filter(a => a.resolved)
  const unacknowledgedAlerts = initialAlerts.filter(a => !a.is_acknowledged && !a.resolved)

  // Statistiques
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const alertsToday = initialAlerts.filter(a => new Date(a.created_at) >= today)
  const resolvedToday = resolvedAlerts.filter(a => a.resolved_at && new Date(a.resolved_at) >= today)

  const avgResolutionTime = resolvedAlerts.length > 0
    ? resolvedAlerts
        .filter(a => a.resolved_at)
        .reduce((acc, a) => {
          const created = new Date(a.created_at).getTime()
          const resolved = new Date(a.resolved_at!).getTime()
          return acc + (resolved - created)
        }, 0) / resolvedAlerts.length / (1000 * 60 * 60) // heures
    : 0

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'warning': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'info': return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="h-5 w-5" />
      case 'warning': return <AlertTriangle className="h-5 w-5" />
      case 'info': return <Info className="h-5 w-5" />
      default: return <AlertTriangle className="h-5 w-5" />
    }
  }

  const AlertCard = ({ alert }: { alert: Alert }) => (
    <div className={`p-4 rounded-lg border ${
      alert.severity === 'critical' ? 'bg-red-500/10 border-red-500/20' :
      alert.severity === 'warning' ? 'bg-yellow-500/10 border-yellow-500/20' :
      'bg-blue-500/10 border-blue-500/20'
    }`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1">
          <div className={`mt-1 ${
            alert.severity === 'critical' ? 'text-red-400' :
            alert.severity === 'warning' ? 'text-yellow-400' :
            'text-blue-400'
          }`}>
            {getSeverityIcon(alert.severity)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h4 className={`font-semibold ${
                alert.severity === 'critical' ? 'text-red-400' :
                alert.severity === 'warning' ? 'text-yellow-400' :
                'text-blue-400'
              }`}>
                {alert.title}
              </h4>
              <Badge className={getSeverityColor(alert.severity)} variant="outline">
                {alert.severity.toUpperCase()}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(alert.created_at).toLocaleString('fr-FR')}
              </span>
              {alert.device && (
                <Link
                  href={`/dashboard/devices/${alert.device.id}`}
                  className="flex items-center gap-1 hover:text-blue-400 transition-colors"
                >
                  <Zap className="h-3 w-3" />
                  {alert.device.name}
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {!alert.is_acknowledged && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAcknowledge(alert.id)}
              disabled={loading}
            >
              <CheckCircle className="h-3 w-3 mr-1" />
              Acquitter
            </Button>
          )}
          {!alert.resolved && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleResolve(alert.id)}
              disabled={loading}
            >
              Résoudre
            </Button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <DashboardLayout user={user} profile={profile} currentPage="alerts">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Alertes</h1>
          <p className="text-lg text-muted-foreground">
            Surveillance et gestion des alertes de vos appareils
          </p>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-red-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertes Actives</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-400">
                {criticalAlerts.length + warningAlerts.length + infoAlerts.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {unacknowledgedAlerts.length} non acquittée{unacknowledgedAlerts.length > 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-yellow-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertes Critiques</CardTitle>
              <XCircle className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-400">{criticalAlerts.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Nécessitent une attention immédiate
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Résolues Aujourd'hui</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-400">{resolvedToday.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Sur {alertsToday.length} alerte{alertsToday.length > 1 ? 's' : ''} aujourd'hui
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Temps Moyen</CardTitle>
              <Clock className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-400">
                {avgResolutionTime > 0 ? `${avgResolutionTime.toFixed(1)}h` : '--'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Temps de résolution moyen
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="active">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Actives ({criticalAlerts.length + warningAlerts.length + infoAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="critical">
              <XCircle className="h-4 w-4 mr-2" />
              Critiques ({criticalAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="warning">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Warnings ({warningAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="info">
              <Info className="h-4 w-4 mr-2" />
              Infos ({infoAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="resolved">
              <CheckCircle className="h-4 w-4 mr-2" />
              Résolues ({resolvedAlerts.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab: Toutes Actives */}
          <TabsContent value="active" className="space-y-4">
            {criticalAlerts.length === 0 && warningAlerts.length === 0 && infoAlerts.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <CheckCircle className="h-16 w-16 text-green-400 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Aucune alerte active</h3>
                  <p className="text-muted-foreground text-center">
                    Tous vos appareils fonctionnent normalement
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {criticalAlerts.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-red-400 flex items-center gap-2">
                      <XCircle className="h-5 w-5" />
                      Alertes Critiques ({criticalAlerts.length})
                    </h3>
                    {criticalAlerts.map(alert => (
                      <AlertCard key={alert.id} alert={alert} />
                    ))}
                  </div>
                )}

                {warningAlerts.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-yellow-400 flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5" />
                      Avertissements ({warningAlerts.length})
                    </h3>
                    {warningAlerts.map(alert => (
                      <AlertCard key={alert.id} alert={alert} />
                    ))}
                  </div>
                )}

                {infoAlerts.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-blue-400 flex items-center gap-2">
                      <Info className="h-5 w-5" />
                      Informations ({infoAlerts.length})
                    </h3>
                    {infoAlerts.map(alert => (
                      <AlertCard key={alert.id} alert={alert} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Tab: Critiques */}
          <TabsContent value="critical" className="space-y-4">
            {criticalAlerts.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <CheckCircle className="h-16 w-16 text-green-400 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Aucune alerte critique</h3>
                  <p className="text-muted-foreground text-center">
                    Aucun problème critique détecté
                  </p>
                </CardContent>
              </Card>
            ) : (
              criticalAlerts.map(alert => (
                <AlertCard key={alert.id} alert={alert} />
              ))
            )}
          </TabsContent>

          {/* Tab: Warnings */}
          <TabsContent value="warning" className="space-y-4">
            {warningAlerts.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <CheckCircle className="h-16 w-16 text-green-400 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Aucun avertissement</h3>
                  <p className="text-muted-foreground text-center">
                    Aucun avertissement en cours
                  </p>
                </CardContent>
              </Card>
            ) : (
              warningAlerts.map(alert => (
                <AlertCard key={alert.id} alert={alert} />
              ))
            )}
          </TabsContent>

          {/* Tab: Infos */}
          <TabsContent value="info" className="space-y-4">
            {infoAlerts.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <Info className="h-16 w-16 text-blue-400 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Aucune information</h3>
                  <p className="text-muted-foreground text-center">
                    Aucune alerte informative en cours
                  </p>
                </CardContent>
              </Card>
            ) : (
              infoAlerts.map(alert => (
                <AlertCard key={alert.id} alert={alert} />
              ))
            )}
          </TabsContent>

          {/* Tab: Résolues */}
          <TabsContent value="resolved" className="space-y-4">
            {resolvedAlerts.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <AlertTriangle className="h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Aucune alerte résolue</h3>
                  <p className="text-muted-foreground text-center">
                    L'historique des alertes résolues apparaîtra ici
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {resolvedAlerts.map(alert => (
                  <div key={alert.id} className="p-4 rounded-lg bg-muted border">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="h-5 w-5 text-green-400 mt-1" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-green-400">{alert.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                          <span>
                            Créée: {new Date(alert.created_at).toLocaleString('fr-FR')}
                          </span>
                          {alert.resolved_at && (
                            <span>
                              Résolue: {new Date(alert.resolved_at).toLocaleString('fr-FR')}
                            </span>
                          )}
                          {alert.device && (
                            <Link
                              href={`/dashboard/devices/${alert.device.id}`}
                              className="hover:text-blue-400"
                            >
                              {alert.device.name}
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
