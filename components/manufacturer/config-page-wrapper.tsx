'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'

type Profile = Database['public']['Tables']['profiles']['Row']

interface ConfigPageWrapperProps {
  user: User
  profile: Profile | null
  children: React.ReactNode
  currentPage?: string
}

export function ConfigPageWrapper({
  user,
  profile,
  children,
  currentPage = 'manufacturer/configurations',
}: ConfigPageWrapperProps) {
  return (
    <DashboardLayout
      user={user}
      profile={profile}
      currentPage={currentPage}
    >
      {children}
    </DashboardLayout>
  )
}
