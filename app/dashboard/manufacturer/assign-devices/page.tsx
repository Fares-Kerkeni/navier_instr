import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { AssignDevicesPage } from '@/components/dashboard/assign-devices-page'

export default async function AssignDevicesPageRoute() {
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

  // Utiliser SERVICE ROLE pour bypasser RLS et récupérer les données
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer les appareils non assignés (avec admin client)
  const { data: devices } = await supabaseAdmin
    .from('devices')
    .select('id, serial_number, name, model, status, created_at, additional_info')
    .is('laboratory_id', null)
    .order('created_at', { ascending: false })

  // Récupérer tous les laboratoires (avec admin client pour bypass RLS)
  const { data: laboratories } = await supabaseAdmin
    .from('laboratories')
    .select('id, name, address, description')
    .order('name')

  return (
    <AssignDevicesPage
      user={user}
      profile={profile}
      initialDevices={devices || []}
      initialLaboratories={laboratories || []}
    />
  )
}
