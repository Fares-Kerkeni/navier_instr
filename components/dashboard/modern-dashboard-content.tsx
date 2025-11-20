'use client'

import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Activity, TrendingUp, AlertTriangle, Battery, Signal, Thermometer, Check, Droplets } from 'lucide-react'
import { useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row']
type Alert = Database['public']['Tables']['alerts']['Row']
type Telemetry = Database['public']['Tables']['device_telemetry']['Row']

interface DashboardContentProps {
  user: User
  profile: Profile | null
  devices?: Device[]
  alerts?: Alert[]
  telemetry?: Telemetry[]
}

export function ModernDashboardContent({ user, profile, devices = [], alerts = [], telemetry = [] }: DashboardContentProps) {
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

  // Calculer les statistiques
  const totalDevices = devices.length
  const activeDevices = devices.filter(d => d.status === 'active').length
  const totalMeasures = telemetry.length
  const unacknowledgedAlerts = alerts.filter(a => !a.is_acknowledged).length

  // Calculer la batterie moyenne
  const batteryLevels = telemetry
    .filter(t => t.battery_level !== null && t.battery_level !== undefined)
    .map(t => t.battery_level as number)
  const avgBattery = batteryLevels.length > 0
    ? Math.round(batteryLevels.reduce((a, b) => a + b, 0) / batteryLevels.length)
    : null

  const hasData = devices.length > 0
  const hasTelemetry = telemetry.length > 0

  // Couleurs pour chaque appareil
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
        battery: t.battery_level || 0,
      })
      return acc
    }, {})

  // Fusionner toutes les données par timestamp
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

      Object.entries(chartDataByDevice).forEach(([deviceId, data]: [string, any]) => {
        const devicePoint = data.find((p: any) => p.timestamp === timestamp)
        if (devicePoint) {
          point[`temp_${deviceId}`] = devicePoint.temperature
          point[`battery_${deviceId}`] = devicePoint.battery
        }
      })

      return point
    })

  return (
    <DashboardLayout user={user} profile={profile} currentPage="dashboard">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Tableau de bord</h1>
          <p className="text-lg text-muted-foreground">
            Vue d'ensemble de vos appareils et données en temps réel
          </p>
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
                      className={`relative px-4 py-2 rounded-lg font-medium transition-all duration-200 border
                        ${isSelected ? 'bg-opacity-20 ring-2 scale-105' : 'bg-opacity-5 hover:bg-opacity-10 scale-100'}`}
                      style={{
                        backgroundColor: isSelected ? `${color}33` : `${color}0D`,
                        borderColor: color,
                        ringColor: color,
                        color: color,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span>{device.name || `Appareil ${index + 1}`}</span>
                        {isSelected && <Check className="h-4 w-4 ml-1" />}
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* KPIs Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Appareils</CardTitle>
              <Signal className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalDevices}</div>
              <p className="text-xs text-muted-foreground">
                {activeDevices > 0 ? `${activeDevices} actif${activeDevices > 1 ? 's' : ''}` : 'Tous offline'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mesures Collectées</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalMeasures}</div>
              <p className="text-xs text-muted-foreground">
                {totalMeasures === 0 ? 'Aucune mesure' : `${totalMeasures} mesure${totalMeasures > 1 ? 's' : ''}`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertes</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{unacknowledgedAlerts}</div>
              <p className="text-xs text-muted-foreground">
                {unacknowledgedAlerts === 0 ? 'Aucune alerte' : `${unacknowledgedAlerts} non acquittée${unacknowledgedAlerts > 1 ? 's' : ''}`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Batterie Moyenne</CardTitle>
              <Battery className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgBattery !== null ? `${avgBattery}%` : '-'}</div>
              <p className="text-xs text-muted-foreground">
                {avgBattery !== null ? 'Niveau moyen' : 'Aucune donnée'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Statistiques détaillées */}
        {hasTelemetry ? (
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-base font-medium">Température Moyenne</CardTitle>
                <Thermometer className="h-5 w-5 text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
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
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-base font-medium">Humidité Moyenne</CardTitle>
                <Droplets className="h-5 w-5 text-cyan-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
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
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-base font-medium">Batterie Moyenne</CardTitle>
                <Battery className="h-5 w-5 text-yellow-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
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
        ) : !hasData && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Activity className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Bienvenue sur Cloud Code</h3>
              <p className="text-muted-foreground text-center mb-6">
                Commencez par ajouter des appareils pour voir vos données et statistiques en temps réel
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
