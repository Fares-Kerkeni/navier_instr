import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModernDashboardContent } from '@/components/dashboard/modern-dashboard-content'
import { isManufacturerEmail } from '@/lib/constants'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  // Si c'est le constructeur, le rediriger vers son interface
  if (isManufacturerEmail(user.email)) {
    redirect('/dashboard/manufacturer')
  }

  // Vérifier si l'utilisateur a un laboratoire
  const { data: userLab } = await supabase
    .from('user_laboratories')
    .select('laboratory_id')
    .eq('user_id', user.id)
    .single()

  // Si pas de laboratoire, rediriger vers la page de jointure
  if (!userLab) {
    redirect('/join-lab')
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
    .select(`
      id,
      serial_number,
      name,
      model,
      status,
      laboratory_id,
      created_at
    `)
    .eq('laboratory_id', userLab.laboratory_id)
    .order('created_at', { ascending: false })

  // Récupérer les alertes non acquittées
  const { data: alerts } = await supabaseAdmin
    .from('alerts')
    .select('id, severity, is_acknowledged')
    .eq('is_acknowledged', false)
    .in('device_id', devices?.map(d => d.id) || [])

  // Récupérer la télémétrie récente pour les statistiques et graphiques (7 jours)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const { data: telemetry } = await supabaseAdmin
    .from('device_telemetry')
    .select('*')
    .in('device_id', devices?.map(d => d.id) || [])
    .gte('created_at', sevenDaysAgo)
    .order('created_at', { ascending: true })

  return (
    <ModernDashboardContent
      user={user}
      profile={profile}
      devices={devices || []}
      alerts={alerts || []}
      telemetry={telemetry || []}
    />
  )
}
