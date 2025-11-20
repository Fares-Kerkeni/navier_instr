import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModernDevicesContent } from '@/components/dashboard/modern-devices-content'

export default async function DevicesPage() {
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
    .select('*')
    .eq('laboratory_id', userLab.laboratory_id)
    .order('created_at', { ascending: false })

  // Pour chaque appareil, récupérer la dernière télémétrie
  const devicesWithTelemetry = await Promise.all(
    (devices || []).map(async (device) => {
      const { data: telemetry } = await supabaseAdmin
        .from('device_telemetry')
        .select('*')
        .eq('device_id', device.id)
        .order('ts', { ascending: false })
        .limit(1)
        .single()

      const { data: alerts } = await supabaseAdmin
        .from('alerts')
        .select('id')
        .eq('device_id', device.id)
        .eq('is_acknowledged', false)

      return {
        ...device,
        latest_telemetry: telemetry,
        unacknowledged_alerts: alerts?.length || 0
      }
    })
  )

  return <ModernDevicesContent user={user} profile={profile} devices={devicesWithTelemetry} />
}
