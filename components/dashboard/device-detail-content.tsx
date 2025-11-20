'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'
import {
  Activity,
  AlertTriangle,
  Battery,
  Thermometer,
  Droplets,
  Wind,
  Gauge,
  ArrowLeft,
  MapPin,
  Clock,
  FileText,
  Settings,
  TrendingUp,
  Wrench,
  Zap,
  Signal
} from 'lucide-react'
import { useRouter } from 'next/navigation'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: { id: string; name: string } | null
}
type Telemetry = Database['public']['Tables']['device_telemetry']['Row']
type Alert = Database['public']['Tables']['alerts']['Row']

interface DeviceDetailContentProps {
  user: User
  profile: Profile | null
  device: Device
  latestTelemetry: Telemetry | null
  recentAlerts: Alert[]
  samplingReports: any[]
  deviceConfig: any | null
  serviceCounters: any | null
  telemetryHistory: Telemetry[]
}

export function DeviceDetailContent({
  user,
  profile,
  device,
  latestTelemetry,
  recentAlerts,
  samplingReports,
  deviceConfig,
  serviceCounters,
  telemetryHistory
}: DeviceDetailContentProps) {
  const router = useRouter()

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-400 border-green-500/20'
      case 'offline': return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
      case 'error': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'maintenance': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'warning': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'info': return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  // Préparer les données pour les graphiques
  const chartData = telemetryHistory.map(t => ({
    time: new Date(t.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    timestamp: new Date(t.created_at).getTime(),
    temperature: t.temperature || 0,
    humidity: t.humidity || 0,
    pressure: t.pressure || 0,
    battery: t.battery_level || 0,
    flow_rate: t.flow_rate || 0,
    back_pressure: t.back_pressure || 0
  })).sort((a, b) => a.timestamp - b.timestamp)

  const criticalAlerts = recentAlerts.filter(a => a.severity === 'critical')
  const warningAlerts = recentAlerts.filter(a => a.severity === 'warning')
  const infoAlerts = recentAlerts.filter(a => a.severity === 'info')

  return (
    <DashboardLayout user={user} profile={profile} currentPage="devices">
      <div className="flex flex-col gap-6 p-8">
        {/* Header avec bouton retour */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => router.push('/dashboard/devices')}
              className="hover:bg-accent"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-bold tracking-tight">{device.name}</h1>
                <Badge className={getStatusColor(device.status)}>
                  <Signal className="h-3 w-3 mr-1" />
                  {device.status}
                </Badge>
              </div>
              <p className="text-lg text-muted-foreground mt-1">
                N° {device.serial_number} • {device.laboratory?.name || 'Non assigné'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Configurer
            </Button>
            <Button variant="outline" size="sm">
              <FileText className="h-4 w-4 mr-2" />
              Rapport
            </Button>
          </div>
        </div>

        {/* KPIs en temps réel - Grid 4 colonnes */}
        {latestTelemetry && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Température</CardTitle>
                <Thermometer className="h-4 w-4 text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {latestTelemetry.temperature?.toFixed(1) || '--'}°C
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  <TrendingUp className="h-3 w-3 inline mr-1" />
                  {latestTelemetry.temperature && latestTelemetry.temperature > 28 ? 'Au-dessus du seuil' : 'Normal'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-cyan-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Humidité</CardTitle>
                <Droplets className="h-4 w-4 text-cyan-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {latestTelemetry.humidity?.toFixed(1) || '--'}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Niveau optimal
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-yellow-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Batterie</CardTitle>
                <Battery className="h-4 w-4 text-yellow-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {latestTelemetry.battery_level?.toFixed(0) || '--'}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {latestTelemetry.battery_level && latestTelemetry.battery_level < 50
                    ? '⚠️ Batterie faible'
                    : '✓ Niveau OK'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-purple-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pression</CardTitle>
                <Gauge className="h-4 w-4 text-purple-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {latestTelemetry.pressure?.toFixed(0) || '--'} hPa
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Pression atmosphérique
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs avec contenu */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">
              <Activity className="h-4 w-4 mr-2" />
              Vue d'ensemble
            </TabsTrigger>
            <TabsTrigger value="charts">
              <TrendingUp className="h-4 w-4 mr-2" />
              Graphiques
            </TabsTrigger>
            <TabsTrigger value="alerts">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Alertes ({recentAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="location">
              <MapPin className="h-4 w-4 mr-2" />
              Localisation
            </TabsTrigger>
            <TabsTrigger value="info">
              <FileText className="h-4 w-4 mr-2" />
              Informations
            </TabsTrigger>
          </TabsList>

          {/* Tab: Vue d'ensemble */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Graphique température + humidité */}
              <Card>
                <CardHeader>
                  <CardTitle>Température & Humidité (24h)</CardTitle>
                  <CardDescription>Évolution des dernières 24 heures</CardDescription>
                </CardHeader>
                <CardContent>
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                        <XAxis
                          dataKey="time"
                          stroke="#888"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis stroke="#888" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1f1f1f',
                            border: '1px solid #333',
                            borderRadius: '8px'
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="temperature"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          name="Température (°C)"
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="humidity"
                          stroke="#06b6d4"
                          strokeWidth={2}
                          name="Humidité (%)"
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      Aucune donnée disponible
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Graphique batterie */}
              <Card>
                <CardHeader>
                  <CardTitle>Niveau de Batterie (24h)</CardTitle>
                  <CardDescription>Décharge de la batterie</CardDescription>
                </CardHeader>
                <CardContent>
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="batteryGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#eab308" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#eab308" stopOpacity={0.1}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                        <XAxis
                          dataKey="time"
                          stroke="#888"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis stroke="#888" domain={[0, 100]} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1f1f1f',
                            border: '1px solid #333',
                            borderRadius: '8px'
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="battery"
                          stroke="#eab308"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#batteryGradient)"
                          name="Batterie (%)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      Aucune donnée disponible
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Statistiques récentes */}
            <Card>
              <CardHeader>
                <CardTitle>Statistiques des 24 dernières heures</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Température Moyenne</p>
                    <p className="text-2xl font-bold text-blue-400">
                      {chartData.length > 0
                        ? (chartData.reduce((sum, d) => sum + d.temperature, 0) / chartData.length).toFixed(1)
                        : '--'}°C
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Humidité Moyenne</p>
                    <p className="text-2xl font-bold text-cyan-400">
                      {chartData.length > 0
                        ? (chartData.reduce((sum, d) => sum + d.humidity, 0) / chartData.length).toFixed(1)
                        : '--'}%
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Décharge Batterie</p>
                    <p className="text-2xl font-bold text-yellow-400">
                      {chartData.length > 1
                        ? `${(chartData[0].battery - chartData[chartData.length - 1].battery).toFixed(0)}%`
                        : '--'}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Mesures Reçues</p>
                    <p className="text-2xl font-bold text-green-400">
                      {chartData.length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Graphiques détaillés */}
          <TabsContent value="charts" className="space-y-4">
            <div className="grid gap-4">
              {/* Graphique pression */}
              <Card>
                <CardHeader>
                  <CardTitle>Pression Atmosphérique (24h)</CardTitle>
                  <CardDescription>Évolution de la pression en hPa</CardDescription>
                </CardHeader>
                <CardContent>
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                        <XAxis dataKey="time" stroke="#888" tick={{ fontSize: 12 }} />
                        <YAxis stroke="#888" domain={['dataMin - 10', 'dataMax + 10']} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1f1f1f',
                            border: '1px solid #333',
                            borderRadius: '8px'
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="pressure"
                          stroke="#a855f7"
                          strokeWidth={2}
                          name="Pression (hPa)"
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      Aucune donnée disponible
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Graphique débit et contre-pression */}
              <Card>
                <CardHeader>
                  <CardTitle>Débit et Contre-Pression (24h)</CardTitle>
                  <CardDescription>Mesures de flux d'air</CardDescription>
                </CardHeader>
                <CardContent>
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                        <XAxis dataKey="time" stroke="#888" tick={{ fontSize: 12 }} />
                        <YAxis stroke="#888" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1f1f1f',
                            border: '1px solid #333',
                            borderRadius: '8px'
                          }}
                        />
                        <Legend />
                        <Bar dataKey="flow_rate" fill="#10b981" name="Débit (L/min)" />
                        <Bar dataKey="back_pressure" fill="#ef4444" name="Contre-pression (Pa)" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      Aucune donnée disponible
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab: Alertes */}
          <TabsContent value="alerts" className="space-y-4">
            <div className="grid gap-4">
              {recentAlerts.length > 0 ? (
                <>
                  {criticalAlerts.length > 0 && (
                    <Card className="border-red-500/20">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-red-400">
                          <AlertTriangle className="h-5 w-5" />
                          Alertes Critiques ({criticalAlerts.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {criticalAlerts.map((alert) => (
                          <div key={alert.id} className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h4 className="font-semibold text-red-400">{alert.title}</h4>
                                <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                                <p className="text-xs text-muted-foreground mt-2">
                                  <Clock className="h-3 w-3 inline mr-1" />
                                  {new Date(alert.created_at).toLocaleString('fr-FR')}
                                </p>
                              </div>
                              <Badge className="bg-red-500/10 text-red-400 border-red-500/20">
                                CRITIQUE
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {warningAlerts.length > 0 && (
                    <Card className="border-yellow-500/20">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-yellow-400">
                          <AlertTriangle className="h-5 w-5" />
                          Avertissements ({warningAlerts.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {warningAlerts.map((alert) => (
                          <div key={alert.id} className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h4 className="font-semibold text-yellow-400">{alert.title}</h4>
                                <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                                <p className="text-xs text-muted-foreground mt-2">
                                  <Clock className="h-3 w-3 inline mr-1" />
                                  {new Date(alert.created_at).toLocaleString('fr-FR')}
                                </p>
                              </div>
                              <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20">
                                WARNING
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {infoAlerts.length > 0 && (
                    <Card className="border-blue-500/20">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-blue-400">
                          <AlertTriangle className="h-5 w-5" />
                          Informations ({infoAlerts.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {infoAlerts.map((alert) => (
                          <div key={alert.id} className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h4 className="font-semibold text-blue-400">{alert.title}</h4>
                                <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                                <p className="text-xs text-muted-foreground mt-2">
                                  <Clock className="h-3 w-3 inline mr-1" />
                                  {new Date(alert.created_at).toLocaleString('fr-FR')}
                                </p>
                              </div>
                              <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                                INFO
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <AlertTriangle className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-semibold mb-2">Aucune alerte</h3>
                    <p className="text-muted-foreground text-center">
                      Aucune alerte n'a été détectée pour cet appareil
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Tab: Localisation */}
          <TabsContent value="location" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Position GPS
                </CardTitle>
                <CardDescription>
                  Dernière position connue de l'appareil
                </CardDescription>
              </CardHeader>
              <CardContent>
                {latestTelemetry?.latitude && latestTelemetry?.longitude ? (
                  <div className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Latitude</label>
                        <p className="text-2xl font-bold">{latestTelemetry.latitude.toFixed(6)}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Longitude</label>
                        <p className="text-2xl font-bold">{latestTelemetry.longitude.toFixed(6)}</p>
                      </div>
                    </div>

                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground mb-2">
                        <Clock className="h-3 w-3 inline mr-1" />
                        Dernière mise à jour: {new Date(latestTelemetry.created_at).toLocaleString('fr-FR')}
                      </p>
                      <a
                        href={`https://www.google.com/maps?q=${latestTelemetry.latitude},${latestTelemetry.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline text-sm"
                      >
                        📍 Ouvrir dans Google Maps
                      </a>
                    </div>

                    {/* Placeholder pour une carte interactive */}
                    <div className="h-[400px] bg-muted rounded-lg flex items-center justify-center">
                      <p className="text-muted-foreground">
                        Carte interactive (intégration à venir)
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16">
                    <MapPin className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-semibold mb-2">Position GPS non disponible</h3>
                    <p className="text-muted-foreground text-center">
                      Cet appareil n'a pas encore envoyé de données GPS
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Informations */}
          <TabsContent value="info" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Informations Techniques</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Modèle</label>
                    <p className="text-lg font-semibold">{device.model || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Numéro de série</label>
                    <p className="text-lg font-semibold font-mono">{device.serial_number}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Version firmware</label>
                    <p className="text-lg font-semibold">{device.firmware_version || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Type d'appareil</label>
                    <p className="text-lg font-semibold">{device.type || 'N/A'}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Historique</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Date d'installation</label>
                    <p className="text-lg font-semibold">
                      {new Date(device.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Dernière connexion</label>
                    <p className="text-lg font-semibold">
                      {device.last_seen
                        ? new Date(device.last_seen).toLocaleString('fr-FR')
                        : 'Jamais'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Laboratoire</label>
                    <p className="text-lg font-semibold">{device.laboratory?.name || 'Non assigné'}</p>
                  </div>
                  {device.description && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Description</label>
                      <p className="text-sm text-muted-foreground">{device.description}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
