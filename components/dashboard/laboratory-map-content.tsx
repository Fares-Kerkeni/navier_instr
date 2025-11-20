'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Map, Package, CheckCircle2, AlertTriangle, XCircle, Activity } from 'lucide-react'
import dynamic from 'next/dynamic'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: { id: string; name: string } | null
  gps?: { latitude: number; longitude: number } | null
}

interface LaboratoryMapContentProps {
  user: User
  profile: Profile | null
  devices: Device[]
}

// Import dynamique de la carte
const ManufacturerDevicesMap = dynamic(
  () => import('./manufacturer-devices-map').then(mod => mod.ManufacturerDevicesMap),
  { ssr: false }
)

export function LaboratoryMapContent({ user, profile, devices }: LaboratoryMapContentProps) {
  // Transformer les devices pour qu'ils aient le champ gps attendu par ManufacturerDevicesMap
  const devicesWithGPS = devices.map(device => ({
    ...device,
    gps: device.latitude && device.longitude ? {
      latitude: device.latitude,
      longitude: device.longitude
    } : null
  }))

  const devicesWithPosition = devicesWithGPS.filter(
    d => d.gps && d.gps.latitude && d.gps.longitude
  )

  const stats = {
    total: devices.length,
    withPosition: devicesWithPosition.length,
    active: devices.filter(d => d.status === 'active').length,
    offline: devices.filter(d => d.status === 'offline').length,
    error: devices.filter(d => d.status === 'error').length,
    maintenance: devices.filter(d => d.status === 'maintenance').length,
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="map">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Carte des Appareils</h1>
            <p className="text-lg text-muted-foreground">
              Visualisez tous vos appareils sur une carte interactive
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Map className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                Appareils au total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Localisés</CardTitle>
              <Map className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-400">{stats.withPosition}</div>
              <p className="text-xs text-muted-foreground">
                Avec position GPS
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Actifs</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">{stats.active}</div>
              <p className="text-xs text-muted-foreground">
                En fonctionnement
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Hors ligne</CardTitle>
              <XCircle className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.offline}</div>
              <p className="text-xs text-muted-foreground">
                Non connectés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En erreur</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-400">{stats.error}</div>
              <p className="text-xs text-muted-foreground">
                Nécessitent attention
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Carte */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Map className="h-5 w-5" />
              Carte Interactive
            </CardTitle>
            <CardDescription>
              Tous vos appareils localisés sur une carte en temps réel
            </CardDescription>
          </CardHeader>
          <CardContent>
            {devicesWithPosition.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[600px] bg-muted rounded-lg">
                <Map className="h-16 w-16 text-muted-foreground mb-4" />
                <p className="text-lg font-semibold">Aucun appareil localisé</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Ajoutez des coordonnées GPS à vos appareils pour les voir sur la carte
                </p>
              </div>
            ) : (
              <ManufacturerDevicesMap devices={devicesWithPosition} />
            )}
          </CardContent>
        </Card>

        {/* Légende des statuts */}
        <Card>
          <CardHeader>
            <CardTitle>Légende</CardTitle>
            <CardDescription>
              Signification des couleurs et icônes sur la carte
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-medium">Actif</p>
                  <p className="text-xs text-muted-foreground">Fonctionne normalement</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-red-500 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-medium">Erreur</p>
                  <p className="text-xs text-muted-foreground">Nécessite attention</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gray-500 flex items-center justify-center">
                  <XCircle className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-medium">Hors ligne</p>
                  <p className="text-xs text-muted-foreground">Non connecté</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-yellow-500 flex items-center justify-center">
                  <Activity className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-medium">Maintenance</p>
                  <p className="text-xs text-muted-foreground">En maintenance</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
