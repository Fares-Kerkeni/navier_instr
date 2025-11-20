'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { ManufacturerDevicesMap } from './manufacturer-devices-map'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: { id: string; name: string } | null
  gps?: { latitude: number; longitude: number } | null
}

interface ModernManufacturerMapContentProps {
  user: User
  profile: Profile | null
  devices: Device[]
}

export function ModernManufacturerMapContent({
  user,
  profile,
  devices
}: ModernManufacturerMapContentProps) {
  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer/map">
      <div className="flex flex-col gap-6 p-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Carte des Appareils</h1>
          <p className="text-lg text-muted-foreground">
            Visualisez la localisation géographique de vos appareils
          </p>
        </div>

        <ManufacturerDevicesMap devices={devices} />
      </div>
    </DashboardLayout>
  )
}
