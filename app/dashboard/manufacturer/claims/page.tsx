import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ManufacturerClaimsContent } from '@/components/dashboard/manufacturer-claims-content'

export default async function ManufacturerClaimsPage() {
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

  // Vérifier que l'utilisateur est un constructeur
  if (profile?.role !== 'manufacturer') {
    redirect('/dashboard')
  }

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer toutes les demandes pour les appareils du constructeur
  const { data: claims } = await supabaseAdmin
    .from('device_claims')
    .select(`
      *,
      device:devices!inner(
        id,
        serial_number,
        name,
        model,
        status
      ),
      laboratory:laboratories(id, name, contact_email),
      requested_by_user:profiles!device_claims_requested_by_fkey(id, full_name, email)
    `)
    .eq('device.manufacturer_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <ManufacturerClaimsContent
      user={user}
      profile={profile}
      claims={claims || []}
    />
  )
}
