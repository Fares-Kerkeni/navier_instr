import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModernManufacturerMapContent } from '@/components/dashboard/modern-manufacturer-map-content'

export default async function ManufacturerMapPage() {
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

  // Vérifier si l'utilisateur est un constructeur
  if (profile?.role !== 'manufacturer') {
    redirect('/dashboard')
  }

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer les appareils avec leurs laboratoires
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
    .order('created_at', { ascending: false })

  // Récupérer les dernières positions GPS pour chaque appareil
  const deviceIds = devices?.map(d => d.id) || []
  const { data: telemetry } = await supabaseAdmin
    .from('device_telemetry')
    .select('device_id, latitude, longitude, created_at')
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
        longitude: t.longitude
      })
    }
  })

  // Ajouter les positions GPS aux appareils
  const devicesWithGPS = devices?.map(device => ({
    ...device,
    gps: latestPositions.get(device.id) || null
  })) || []

  return (
    <ModernManufacturerMapContent
      user={user}
      profile={profile}
      devices={devicesWithGPS}
    />
  )
}
