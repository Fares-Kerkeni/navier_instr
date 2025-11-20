import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { RequestDeviceContent } from '@/components/dashboard/request-device-content'

export default async function RequestDevicePage() {
  const supabase = await createClient()

  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Rediriger les constructeurs
  if (profile?.role === 'manufacturer') {
    redirect('/dashboard/manufacturer')
  }

  // Récupérer les laboratoires de l'utilisateur où il est admin
  const { data: userLabs } = await supabase
    .from('user_laboratories')
    .select('laboratory_id, is_admin, laboratory:laboratories(id, name)')
    .eq('user_id', user.id)
    .eq('is_admin', true)

  if (!userLabs || userLabs.length === 0) {
    redirect('/dashboard')
  }

  // Récupérer les demandes en attente de l'utilisateur
  const labIds = userLabs.map(ul => ul.laboratory_id)

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: pendingClaims } = await supabaseAdmin
    .from('device_claims')
    .select(`
      *,
      device:devices(
        id,
        serial_number,
        name,
        model,
        status,
        manufacturer:profiles!devices_manufacturer_id_fkey(id, full_name, email, company_name)
      ),
      laboratory:laboratories(id, name)
    `)
    .in('laboratory_id', labIds)
    .order('created_at', { ascending: false })

  return (
    <RequestDeviceContent
      user={user}
      profile={profile}
      userLabs={userLabs}
      pendingClaims={pendingClaims || []}
    />
  )
}
