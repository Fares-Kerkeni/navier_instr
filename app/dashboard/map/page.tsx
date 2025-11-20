import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { LaboratoryMapContent } from '@/components/dashboard/laboratory-map-content'

export default async function LaboratoryMapPage() {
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

  // Vérifier que l'utilisateur est un laboratoire (pas un constructeur)
  if (profile?.role === 'manufacturer') {
    redirect('/dashboard/manufacturer/map')
  }

  // Récupérer les laboratoires de l'utilisateur
  const { data: userLabs } = await supabase
    .from('user_laboratories')
    .select('laboratory_id, is_admin')
    .eq('user_id', user.id)

  if (!userLabs || userLabs.length === 0) {
    redirect('/dashboard/join-lab')
  }

  const labIds = userLabs.map(ul => ul.laboratory_id)

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer les appareils de ses laboratoires
  const { data: devices } = await supabaseAdmin
    .from('devices')
    .select(`
      id,
      serial_number,
      name,
      model,
      status,
      laboratory_id,
      laboratory:laboratories(id, name)
    `)
    .in('laboratory_id', labIds)
    .order('created_at', { ascending: false })

  // Récupérer les dernières positions GPS pour chaque appareil
  const deviceIds = devices?.map(d => d.id) || []
  const { data: telemetry } = await supabaseAdmin
    .from('device_telemetry')
    .select('device_id, latitude, longitude, temperature, battery_level, created_at')
    .in('device_id', deviceIds)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null)
    .order('created_at', { ascending: false })

  // Créer un map des dernières positions par appareil
  const latestPositions = new Map()
  telemetry?.forEach(t => {
    if (!latestPositions.has(t.device_id)) {
      latestPositions.set(t.device_id, {
        latitude: t.latitude,
        longitude: t.longitude,
        temperature: t.temperature,
        battery_level: t.battery_level,
        created_at: t.created_at
      })
    }
  })

  // Ajouter les positions GPS aux appareils
  const devicesWithLocation = devices?.map(device => {
    const position = latestPositions.get(device.id)
    return {
      ...device,
      latitude: position?.latitude || null,
      longitude: position?.longitude || null,
      last_temperature: position?.temperature || null,
      last_battery: position?.battery_level || null,
      last_seen: position?.created_at || null
    }
  }) || []

  // Filtrer uniquement les appareils avec position
  const devicesWithValidLocation = devicesWithLocation.filter(d => d.latitude && d.longitude)

  return (
    <LaboratoryMapContent
      user={user}
      profile={profile}
      devices={devicesWithValidLocation}
    />
  )
}
