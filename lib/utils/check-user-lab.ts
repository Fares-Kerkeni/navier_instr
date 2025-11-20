import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

/**
 * Vérifie si l'utilisateur est membre d'un laboratoire
 * Redirige vers /dashboard/join-lab si non membre
 * Retourne les infos du laboratoire si membre
 */
export async function checkUserLaboratory() {
  const supabase = await createClient()

  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/login')
  }

  // Vérifier si l'utilisateur a un laboratoire
  const { data: userLab } = await supabase
    .from('user_laboratories')
    .select('laboratory_id, is_admin')
    .eq('user_id', user.id)
    .single()

  // Si pas de laboratoire, rediriger vers la page de jointure
  if (!userLab) {
    redirect('/dashboard/join-lab')
  }

  return {
    user,
    laboratoryId: userLab.laboratory_id,
    isAdmin: userLab.is_admin
  }
}
