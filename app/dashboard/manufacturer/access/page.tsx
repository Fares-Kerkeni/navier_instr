import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ModernManufacturerAccessContent } from '@/components/dashboard/modern-manufacturer-access-content'

export default async function ManufacturerAccessPage() {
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

  return (
    <ModernManufacturerAccessContent
      user={user}
      profile={profile}
    />
  )
}
