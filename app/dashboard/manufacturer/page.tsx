import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModernManufacturerOverviewContent } from '@/components/dashboard/modern-manufacturer-overview-content'

export default async function ManufacturerPage() {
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

  // Récupérer UNIQUEMENT les appareils (pas les données de prélèvement)
  const { data: devices } = await supabaseAdmin
    .from('devices')
    .select(`
      id,
      serial_number,
      name,
      model,
      firmware_version,
      status,
      laboratory_id,
      created_at,
      updated_at,
      laboratory:laboratories(id, name)
    `)
    .order('created_at', { ascending: false })

  // Récupérer tous les laboratoires
  const { data: laboratories } = await supabaseAdmin
    .from('laboratories')
    .select('id, name, description')
    .order('name', { ascending: true })

  return (
    <ModernManufacturerOverviewContent
      user={user}
      profile={profile}
      devices={devices || []}
      laboratories={laboratories || []}
    />
  )
}
