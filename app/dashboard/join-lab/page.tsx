import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { JoinLabPageContent } from '@/components/dashboard/join-lab-page-content'

export default async function JoinLabPage() {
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

  // Vérifier si l'utilisateur a déjà un labo
  const { data: userLab } = await supabase
    .from('user_laboratories')
    .select('laboratory_id')
    .eq('user_id', user.id)
    .single()

  // Si déjà membre d'un labo, rediriger vers le dashboard
  if (userLab) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-black">
      <JoinLabPageContent user={user} profile={profile} />
    </div>
  )
}
