import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AddDeviceContent } from '@/components/dashboard/add-device-content'

export default async function AddDevicePage() {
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

  return (
    <AddDeviceContent
      user={user}
      profile={profile}
    />
  )
}
