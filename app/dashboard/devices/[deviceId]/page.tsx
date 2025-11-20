import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { DeviceDetailContent } from '@/components/dashboard/device-detail-content'

interface PageProps {
  params: Promise<{ deviceId: string }>
}

export default async function DeviceDetailPage({ params }: PageProps) {
  const { deviceId } = await params
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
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

  // Récupérer l'appareil
  const { data: device } = await supabaseAdmin
    .from('devices')
    .select(`
      *,
      laboratory:laboratories(id, name)
    `)
    .eq('id', deviceId)
    .single()

  if (!device) {
    redirect('/dashboard/devices')
  }

  // Vérifier les permissions
  if (profile?.role !== 'manufacturer') {
    const { data: userLab } = await supabase
      .from('user_laboratories')
      .select('laboratory_id')
      .eq('user_id', user.id)
      .eq('laboratory_id', device.laboratory_id)
      .single()

    if (!userLab) {
      redirect('/dashboard/devices')
    }
  }

  // Récupérer la dernière télémétrie
  const { data: latestTelemetry } = await supabaseAdmin
    .from('device_telemetry')
    .select('*')
    .eq('device_id', deviceId)
    .order('ts', { ascending: false })
    .limit(1)
    .single()

  // Récupérer les alertes récentes (7 derniers jours)
  const { data: recentAlerts } = await supabaseAdmin
    .from('alerts')
    .select('*')
    .eq('device_id', deviceId)
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .order('created_at', { ascending: false })
    .limit(20)

  // Récupérer les rapports d'échantillonnage
  const { data: samplingReports } = await supabaseAdmin
    .from('sampling_reports')
    .select('*')
    .eq('device_id', deviceId)
    .order('sampling_date', { ascending: false })
    .limit(10)

  // Récupérer la config active
  const { data: deviceConfig } = await supabaseAdmin
    .from('device_config')
    .select('*')
    .eq('device_id', deviceId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  // Récupérer les compteurs de service
  const { data: serviceCounters } = await supabaseAdmin
    .from('device_service_counters')
    .select('*')
    .eq('device_id', deviceId)
    .single()

  // Récupérer l'historique de télémétrie (dernières 24h)
  const { data: telemetryHistory } = await supabaseAdmin
    .from('device_telemetry')
    .select('*')
    .eq('device_id', deviceId)
    .gte('received_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .order('ts', { ascending: true })
    .limit(100)

  return (
    <DeviceDetailContent
      user={user}
      profile={profile}
      device={device}
      latestTelemetry={latestTelemetry}
      recentAlerts={recentAlerts || []}
      samplingReports={samplingReports || []}
      deviceConfig={deviceConfig}
      serviceCounters={serviceCounters}
      telemetryHistory={telemetryHistory || []}
    />
  )
}
