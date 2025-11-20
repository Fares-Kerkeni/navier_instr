'use client'

import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { BarChart3, TrendingUp, Activity, Zap, Download, Thermometer, Droplets, Battery, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useState } from 'react'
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
  ResponsiveContainer,
} from 'recharts'

type Profile = Database['public']['Tables']['profiles']['Row']
type Telemetry = Database['public']['Tables']['device_telemetry']['Row']
type Alert = Database['public']['Tables']['alerts']['Row']
type Device = Database['public']['Tables']['devices']['Row']

interface ModernAnalyticsContentProps {
  user: User
  profile: Profile | null
  telemetry: Telemetry[]
  alerts: Alert[]
  devices: Device[]
}

export function ModernAnalyticsContent({ user, profile, telemetry, alerts, devices }: ModernAnalyticsContentProps) {
  // État pour les appareils sélectionnés
  const [selectedDevices, setSelectedDevices] = useState<Set<string>>(
    new Set(devices.map(d => d.id))
  )

  // Fonction pour toggle un appareil
  const toggleDevice = (deviceId: string) => {
    const newSelected = new Set(selectedDevices)
    if (newSelected.has(deviceId)) {
      newSelected.delete(deviceId)
    } else {
      newSelected.add(deviceId)
    }
    setSelectedDevices(newSelected)
  }

  // Fonction pour tout sélectionner/désélectionner
  const toggleAll = () => {
    if (selectedDevices.size === devices.length) {
      setSelectedDevices(new Set())
    } else {
      setSelectedDevices(new Set(devices.map(d => d.id)))
    }
  }
  // Calculer les statistiques réelles
  const totalMeasures = telemetry.length
  const activeDevices = devices.filter(d => d.status === 'active').length
  const totalAlerts = alerts.length
  const criticalAlerts = alerts.filter(a => a.severity === 'critical').length

  // Calculer qualité des données (pourcentage de mesures complètes)
  const completeMeasures = telemetry.filter(t =>
    t.temperature !== null &&
    t.humidity !== null &&
    t.battery_level !== null
  ).length
  const dataQuality = totalMeasures > 0 ? Math.round((completeMeasures / totalMeasures) * 100) : 0

  // Couleurs vibrantes pour chaque appareil
  const deviceColors = [
    '#3b82f6', // bleu
    '#10b981', // vert
    '#f59e0b', // orange
    '#8b5cf6', // violet
    '#ec4899', // rose
    '#06b6d4', // cyan
  ]

  // Préparer les données PAR APPAREIL - TOUS LES POINTS - FILTRÉ par sélection
  const chartDataByDevice = telemetry
    .filter(t => t.created_at && t.temperature !== null && selectedDevices.has(t.device_id!))
    .sort((a, b) => new Date(a.created_at!).getTime() - new Date(b.created_at!).getTime())
    .reduce((acc: any, t) => {
      const deviceId = t.device_id
      if (!acc[deviceId]) {
        acc[deviceId] = []
      }
      acc[deviceId].push({
        time: new Date(t.created_at!).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }),
        timestamp: new Date(t.created_at!).getTime(),
        temperature: t.temperature || 0,
        humidity: t.humidity || 0,
        battery: t.battery_level || 0,
      })
      return acc
    }, {})

  // Fusionner toutes les données par timestamp pour le graphique
  const allTimestamps = new Set<number>()
  Object.values(chartDataByDevice).forEach((data: any) => {
    data.forEach((point: any) => allTimestamps.add(point.timestamp))
  })

  const chartData = Array.from(allTimestamps)
    .sort((a, b) => a - b)
    .map(timestamp => {
      const point: any = {
        time: new Date(timestamp).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }),
        timestamp
      }

      // Ajouter les valeurs de chaque appareil
      Object.entries(chartDataByDevice).forEach(([deviceId, data]: [string, any]) => {
        const devicePoint = data.find((p: any) => p.timestamp === timestamp)
        if (devicePoint) {
          point[`temp_${deviceId}`] = devicePoint.temperature
          point[`humidity_${deviceId}`] = devicePoint.humidity
          point[`battery_${deviceId}`] = devicePoint.battery
        }
      })

      return point
    })

  const hasData = telemetry.length > 0

  return (
    <DashboardLayout user={user} profile={profile} currentPage="analytics">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Analyses</h1>
            <p className="text-lg text-muted-foreground">
              Analyses détaillées et insights de vos données (7 derniers jours)
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Exporter
            </Button>
          </div>
        </div>

        {/* Sélecteur d'appareils */}
        {devices.length > 0 && (
          <Card className="bg-gradient-to-r from-slate-900 to-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-blue-400" />
                  Filtrer par appareil
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleAll}
                  className="text-xs"
                >
                  {selectedDevices.size === devices.length ? 'Tout désélectionner' : 'Tout sélectionner'}
                </Button>
              </CardTitle>
              <CardDescription className="text-slate-400">
                {selectedDevices.size} appareil{selectedDevices.size > 1 ? 's' : ''} sélectionné{selectedDevices.size > 1 ? 's' : ''}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {devices.map((device, index) => {
                  const isSelected = selectedDevices.has(device.id)
                  const color = deviceColors[index % deviceColors.length]

                  return (
                    <button
                      key={device.id}
                      onClick={() => toggleDevice(device.id)}
                      className={`
                        relative px-4 py-2 rounded-lg font-medium transition-all duration-200
                        ${isSelected
                          ? 'bg-opacity-20 ring-2 scale-105'
                          : 'bg-opacity-5 hover:bg-opacity-10 scale-100'
                        }
                      `}
                      style={{
                        backgroundColor: isSelected ? `${color}33` : `${color}0D`,
                        borderColor: color,
                        color: color,
                        ringColor: color,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span>{device.name || `Appareil ${index + 1}`}</span>
                        {isSelected && (
                          <Check className="h-4 w-4 ml-1" />
                        )}
                      </div>
                      {isSelected && (
                        <div
                          className="absolute inset-0 rounded-lg opacity-20"
                          style={{
                            boxShadow: `0 0 20px ${color}`
                          }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* KPIs Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mesures Totales</CardTitle>
              <Activity className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalMeasures}</div>
              <p className="text-xs text-muted-foreground">
                {activeDevices} appareil{activeDevices > 1 ? 's' : ''} actif{activeDevices > 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Qualité des Données</CardTitle>
              <BarChart3 className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{dataQuality}%</div>
              <p className="text-xs text-muted-foreground">
                {completeMeasures}/{totalMeasures} mesures complètes
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-yellow-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertes Générées</CardTitle>
              <TrendingUp className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalAlerts}</div>
              <p className="text-xs text-muted-foreground">
                {criticalAlerts} critique{criticalAlerts > 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Disponibilité</CardTitle>
              <Zap className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{activeDevices > 0 ? '100%' : '0%'}</div>
              <p className="text-xs text-muted-foreground">
                Tous les appareils en ligne
              </p>
            </CardContent>
          </Card>
        </div>

        {hasData ? (
          <>
            {/* Graphiques */}
            <div className="grid gap-4">
              {/* Graphique Température par Appareil */}
              <Card className="bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Thermometer className="h-6 w-6 text-blue-400" />
                    Température par Appareil
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Tous les points de mesure - {chartData.length} enregistrements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={chartData}>
                      <defs>
                        {Object.keys(chartDataByDevice).map((deviceId, index) => (
                          <linearGradient key={`gradient-${deviceId}`} id={`tempGrad-${deviceId}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={deviceColors[index % deviceColors.length]} stopOpacity={0.8}/>
                            <stop offset="95%" stopColor={deviceColors[index % deviceColors.length]} stopOpacity={0.2}/>
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
                      <XAxis
                        dataKey="time"
                        stroke="#94a3b8"
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickMargin={10}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        tick={{ fontSize: 12, fill: '#94a3b8' }}
                        label={{ value: '°C', angle: -90, position: 'insideLeft', fill: '#94a3b8' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1e293b',
                          border: '1px solid #475569',
                          borderRadius: '12px',
                          boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                        }}
                        labelStyle={{ color: '#e2e8f0', fontWeight: 'bold' }}
                      />
                      <Legend
                        wrapperStyle={{ paddingTop: '20px' }}
                        iconType="circle"
                      />
                      {Object.entries(chartDataByDevice).map(([deviceId, _], index) => {
                        const device = devices.find(d => d.id === deviceId)
                        return (
                          <Line
                            key={deviceId}
                            type="monotone"
                            dataKey={`temp_${deviceId}`}
                            stroke={deviceColors[index % deviceColors.length]}
                            strokeWidth={3}
                            name={device?.name || `Appareil ${index + 1}`}
                            dot={{ r: 4, strokeWidth: 2, fill: deviceColors[index % deviceColors.length] }}
                            activeDot={{ r: 6, strokeWidth: 0 }}
                            connectNulls
                          />
                        )
                      })}
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Graphique Humidité par Appareil */}
              <Card className="bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Droplets className="h-6 w-6 text-cyan-400" />
                    Humidité par Appareil
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Tous les points de mesure - {chartData.length} enregistrements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
                      <XAxis
                        dataKey="time"
                        stroke="#94a3b8"
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickMargin={10}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        tick={{ fontSize: 12, fill: '#94a3b8' }}
                        label={{ value: '%', angle: -90, position: 'insideLeft', fill: '#94a3b8' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1e293b',
                          border: '1px solid #475569',
                          borderRadius: '12px',
                          boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                        }}
                        labelStyle={{ color: '#e2e8f0', fontWeight: 'bold' }}
                      />
                      <Legend
                        wrapperStyle={{ paddingTop: '20px' }}
                        iconType="circle"
                      />
                      {Object.entries(chartDataByDevice).map(([deviceId, _], index) => {
                        const device = devices.find(d => d.id === deviceId)
                        return (
                          <Line
                            key={deviceId}
                            type="monotone"
                            dataKey={`humidity_${deviceId}`}
                            stroke={deviceColors[index % deviceColors.length]}
                            strokeWidth={3}
                            name={device?.name || `Appareil ${index + 1}`}
                            dot={{ r: 4, strokeWidth: 2, fill: deviceColors[index % deviceColors.length] }}
                            activeDot={{ r: 6, strokeWidth: 0 }}
                            connectNulls
                          />
                        )
                      })}
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Graphique Batterie par Appareil */}
              <Card className="bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Battery className="h-6 w-6 text-yellow-400" />
                    Niveau de Batterie par Appareil
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Tous les points de mesure - {chartData.length} enregistrements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <AreaChart data={chartData}>
                      <defs>
                        {Object.keys(chartDataByDevice).map((deviceId, index) => (
                          <linearGradient key={`battGrad-${deviceId}`} id={`battGrad-${deviceId}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={deviceColors[index % deviceColors.length]} stopOpacity={0.6}/>
                            <stop offset="95%" stopColor={deviceColors[index % deviceColors.length]} stopOpacity={0.05}/>
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
                      <XAxis
                        dataKey="time"
                        stroke="#94a3b8"
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickMargin={10}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        domain={[0, 100]}
                        tick={{ fontSize: 12, fill: '#94a3b8' }}
                        label={{ value: '%', angle: -90, position: 'insideLeft', fill: '#94a3b8' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1e293b',
                          border: '1px solid #475569',
                          borderRadius: '12px',
                          boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                        }}
                        labelStyle={{ color: '#e2e8f0', fontWeight: 'bold' }}
                      />
                      <Legend
                        wrapperStyle={{ paddingTop: '20px' }}
                        iconType="circle"
                      />
                      {Object.entries(chartDataByDevice).map(([deviceId, _], index) => {
                        const device = devices.find(d => d.id === deviceId)
                        return (
                          <Area
                            key={deviceId}
                            type="monotone"
                            dataKey={`battery_${deviceId}`}
                            stroke={deviceColors[index % deviceColors.length]}
                            strokeWidth={3}
                            fill={`url(#battGrad-${deviceId})`}
                            name={device?.name || `Appareil ${index + 1}`}
                            connectNulls
                          />
                        )
                      })}
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Statistiques détaillées */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Température Moyenne</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {(() => {
                      const temps = telemetry
                        .filter(t => t.temperature !== null && selectedDevices.has(t.device_id!))
                        .map(t => t.temperature as number)
                      return temps.length > 0
                        ? (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1)
                        : '0'
                    })()}°C
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Sur {telemetry.filter(t => t.temperature !== null && selectedDevices.has(t.device_id!)).length} points de mesure
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Humidité Moyenne</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {(() => {
                      const humidities = telemetry
                        .filter(t => t.humidity !== null && selectedDevices.has(t.device_id!))
                        .map(t => t.humidity as number)
                      return humidities.length > 0
                        ? (humidities.reduce((a, b) => a + b, 0) / humidities.length).toFixed(1)
                        : '0'
                    })()}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Sur {telemetry.filter(t => t.humidity !== null && selectedDevices.has(t.device_id!)).length} points de mesure
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Batterie Moyenne</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {(() => {
                      const batteries = telemetry
                        .filter(t => t.battery_level !== null && selectedDevices.has(t.device_id!))
                        .map(t => t.battery_level as number)
                      return batteries.length > 0
                        ? (batteries.reduce((a, b) => a + b, 0) / batteries.length).toFixed(0)
                        : '0'
                    })()}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Sur {telemetry.filter(t => t.battery_level !== null && selectedDevices.has(t.device_id!)).length} points de mesure
                  </p>
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <BarChart3 className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Aucune donnée d'analyse disponible</h3>
              <p className="text-muted-foreground text-center mb-6">
                Les analyses et statistiques apparaîtront ici une fois que vos appareils auront collecté des données
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
