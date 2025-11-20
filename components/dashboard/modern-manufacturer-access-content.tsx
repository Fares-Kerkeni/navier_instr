'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { ManufacturerAccessCodes } from './manufacturer-access-codes'

type Profile = Database['public']['Tables']['profiles']['Row']

interface ModernManufacturerAccessContentProps {
  user: User
  profile: Profile | null
}

export function ModernManufacturerAccessContent({
  user,
  profile
}: ModernManufacturerAccessContentProps) {
  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer/access">
      <div className="flex flex-col gap-6 p-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Gestion des Accès</h1>
          <p className="text-lg text-muted-foreground">
            Gérez les codes d'accès temporaires pour les laboratoires
          </p>
        </div>

        <ManufacturerAccessCodes user={user} />
      </div>
    </DashboardLayout>
  )
}
