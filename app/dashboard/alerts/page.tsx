import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModernAlertsContent } from '@/components/dashboard/modern-alerts-content'

export default async function AlertsPage() {
  const supabase = await createClient()

  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  // Vérifier si l'utilisateur a un laboratoire
  const { data: userLab } = await supabase
    .from('user_laboratories')
    .select('laboratory_id')
    .eq('user_id', user.id)
    .single()

  if (!userLab) {
    redirect('/dashboard/join-lab')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer tous les appareils du laboratoire pour filtrer les alertes
  const { data: devices } = await supabaseAdmin
    .from('devices')
    .select('id')
    .eq('laboratory_id', userLab.laboratory_id)

  const deviceIds = devices?.map(d => d.id) || []

  if (deviceIds.length === 0) {
    return <ModernAlertsContent user={user} profile={profile} alerts={[]} />
  }

  // Récupérer toutes les alertes des appareils du laboratoire
  const { data: alerts } = await supabaseAdmin
    .from('alerts')
    .select(`
      *,
      device:devices!inner(
        id,
        name,
        serial_number,
        status
      )
    `)
    .in('device_id', deviceIds)
    .order('created_at', { ascending: false })
    .limit(100)

  return <ModernAlertsContent user={user} profile={profile} alerts={alerts || []} />
}
