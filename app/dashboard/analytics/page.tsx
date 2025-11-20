import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModernAnalyticsContent } from '@/components/dashboard/modern-analytics-content'

export default async function AnalyticsPage() {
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

  // Récupérer les appareils du laboratoire
  const { data: devices } = await supabaseAdmin
    .from('devices')
    .select('id, serial_number, name, status')
    .eq('laboratory_id', userLab.laboratory_id)

  const deviceIds = devices?.map(d => d.id) || []

  // Récupérer la télémétrie des 7 derniers jours
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const { data: telemetry } = await supabaseAdmin
    .from('device_telemetry')
    .select('*')
    .in('device_id', deviceIds)
    .gte('created_at', sevenDaysAgo)
    .order('created_at', { ascending: true })

  // Récupérer les alertes
  const { data: alerts } = await supabaseAdmin
    .from('alerts')
    .select('*')
    .in('device_id', deviceIds)

  return (
    <ModernAnalyticsContent
      user={user}
      profile={profile}
      telemetry={telemetry || []}
      alerts={alerts || []}
      devices={devices || []}
    />
  )
}
