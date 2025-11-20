import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { ManufacturerDevicesPage } from '@/components/dashboard/manufacturer-devices-page'

export default async function ManufacturerDevicesPageRoute() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'manufacturer') {
    redirect('/dashboard')
  }

  // Utiliser SERVICE ROLE pour bypasser RLS et récupérer tous les appareils avec leurs laboratoires
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer tous les appareils avec leurs laboratoires
  const { data: devices, error } = await supabaseAdmin
    .from('devices')
    .select(`
      *,
      laboratory:laboratories(id, name)
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Erreur lors de la récupération des appareils:', error)
  }

  return <ManufacturerDevicesPage user={user} profile={profile} devices={devices || []} />
}
