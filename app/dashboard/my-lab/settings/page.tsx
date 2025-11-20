import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { LabSettingsContent } from '@/components/dashboard/lab-settings-content'

export default async function LabSettingsPage() {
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

  if (profile?.role === 'manufacturer') {
    redirect('/dashboard/manufacturer')
  }

  // Récupérer le laboratoire de l'utilisateur
  const { data: userLab } = await supabase
    .from('user_laboratories')
    .select('laboratory_id, is_admin')
    .eq('user_id', user.id)
    .single()

  if (!userLab || !userLab.is_admin) {
    redirect('/dashboard/my-lab')
  }

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Get laboratory details
  const { data: laboratory } = await supabaseAdmin
    .from('laboratories')
    .select('*')
    .eq('id', userLab.laboratory_id)
    .single()

  return (
    <LabSettingsContent
      user={user}
      profile={profile}
      laboratory={laboratory}
    />
  )
}
