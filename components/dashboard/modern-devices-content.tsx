'use client'

import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Database } from '@/lib/types/database.types'
import { DeviceTelemetry } from '@/lib/types/iot.types'
import { DashboardLayout } from './dashboard-layout'
import { Package, Wifi, WifiOff, Battery, BatteryWarning, AlertTriangle, Thermometer, Droplets, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  latest_telemetry?: DeviceTelemetry | null
  unacknowledged_alerts?: number
}

interface ModernDevicesContentProps {
  user: User
  profile: Profile | null
  devices: Device[]
}

export function ModernDevicesContent({ user, profile, devices }: ModernDevicesContentProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-400 border-green-500/20'
      case 'offline': return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
      case 'error': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'maintenance': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    }
  }

  const activeDevices = devices.filter(d => d.status === 'active')
  const offlineDevices = devices.filter(d => d.status === 'offline')

  const devicesWithBattery = devices.filter(d => d.latest_telemetry?.battery_level)
  const avgBattery = devicesWithBattery.length > 0
    ? devicesWithBattery.reduce((acc, d) => acc + (d.latest_telemetry?.battery_level || 0), 0) / devicesWithBattery.length
    : 0

  return (
    <DashboardLayout user={user} profile={profile} currentPage="devices">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Appareils</h1>
            <p className="text-lg text-muted-foreground">
              Gérez et surveillez tous vos appareils IoT
            </p>
          </div>
          <Link href="/dashboard/devices/request">
            <Button>
              <Package className="mr-2 h-4 w-4" />
              Demander un appareil
            </Button>
          </Link>
        </div>

        {/* KPIs Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Appareils</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{devices.length}</div>
              <p className="text-xs text-muted-foreground">
                {devices.length === 0 ? 'Aucun appareil' : `${devices.length} appareil${devices.length > 1 ? 's' : ''}`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Appareils Actifs</CardTitle>
              <Wifi className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">{activeDevices.length}</div>
              <p className="text-xs text-muted-foreground">
                {activeDevices.length === 0 ? 'Aucun actif' : 'En ligne'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Hors ligne</CardTitle>
              <WifiOff className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{offlineDevices.length}</div>
              <p className="text-xs text-muted-foreground">
                {offlineDevices.length === 0 ? 'Tous en ligne' : 'À vérifier'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Batterie Moyenne</CardTitle>
              <Battery className={`h-4 w-4 ${avgBattery < 20 ? 'text-red-400' : avgBattery < 50 ? 'text-yellow-400' : 'text-green-400'}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgBattery > 0 ? `${avgBattery.toFixed(0)}%` : '-'}</div>
              <p className="text-xs text-muted-foreground">
                {avgBattery === 0 ? 'Aucune donnée' : avgBattery < 20 ? 'Niveau critique' : 'Niveau OK'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Liste des appareils */}
        {devices.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Package className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Aucun appareil disponible</h3>
              <p className="text-muted-foreground text-center mb-6">
                Demandez l'attribution d'un appareil pour commencer
              </p>
              <Link href="/dashboard/devices/request">
                <Button>
                  <Package className="mr-2 h-4 w-4" />
                  Demander un appareil
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {devices.map((device) => (
              <Card key={device.id} className="hover:bg-accent transition-colors">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{device.name}</CardTitle>
                    <Badge className={getStatusColor(device.status)}>
                      {device.status}
                    </Badge>
                  </div>
                  <CardDescription className="font-mono text-xs">
                    {device.serial_number}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {device.latest_telemetry ? (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <Thermometer className="h-4 w-4 text-orange-400" />
                          <div>
                            <p className="text-xs text-muted-foreground">Température</p>
                            <p className="font-semibold">{device.latest_telemetry.temperature?.toFixed(1)}°C</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Droplets className="h-4 w-4 text-blue-400" />
                          <div>
                            <p className="text-xs text-muted-foreground">Humidité</p>
                            <p className="font-semibold">{device.latest_telemetry.humidity?.toFixed(0)}%</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Battery className={`h-4 w-4 ${device.latest_telemetry.battery_level && device.latest_telemetry.battery_level < 20 ? 'text-red-400' : 'text-green-400'}`} />
                          <div>
                            <p className="text-xs text-muted-foreground">Batterie</p>
                            <p className="font-semibold">{device.latest_telemetry.battery_level?.toFixed(0)}%</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {(device.unacknowledged_alerts || 0) > 0 ? (
                            <>
                              <AlertTriangle className="h-4 w-4 text-red-400" />
                              <div>
                                <p className="text-xs text-muted-foreground">Alertes</p>
                                <p className="font-semibold text-red-400">{device.unacknowledged_alerts}</p>
                              </div>
                            </>
                          ) : (
                            <p className="text-xs text-muted-foreground">Aucune alerte</p>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Dernière mesure: {new Date(device.latest_telemetry.received_at).toLocaleString('fr-FR')}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground py-2">Aucune donnée de télémétrie</p>
                  )}
                  <Link href={`/dashboard/devices/${device.id}`}>
                    <Button variant="outline" className="w-full">
                      Voir les détails
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

      </div>
    </DashboardLayout>
  )
}
