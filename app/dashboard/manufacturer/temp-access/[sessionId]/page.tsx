import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ManufacturerTempAccessContent } from '@/components/dashboard/manufacturer-temp-access-content'

interface PageProps {
  params: Promise<{ sessionId: string }>
}

export default async function ManufacturerTempAccessPage({ params }: PageProps) {
  const { sessionId } = await params
  const supabase = await createClient()

  // Vérifier l'authentification
  const { data: { user } = {}, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // Récupérer le profil
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Vérifier que c'est bien un constructeur
  if (profile?.role !== 'manufacturer') {
    redirect('/dashboard')
  }

  // Vérifier la session
  const { data: sessionData, error: sessionError } = await supabase
    .rpc('verify_manufacturer_session', { p_session_id: sessionId })

  console.log('Session data:', sessionData, 'Error:', sessionError)

  if (sessionError || !sessionData || sessionData.length === 0 || !sessionData[0]?.is_valid) {
    redirect('/dashboard/manufacturer/access?error=session_invalid')
  }

  const session = sessionData[0]
  const labId = session.laboratory_id

  console.log('Laboratory ID:', labId)

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer les infos du laboratoire
  const { data: laboratory, error: labError } = await supabaseAdmin
    .from('laboratories')
    .select('*')
    .eq('id', labId)
    .single()

  console.log('Laboratory:', laboratory, 'Error:', JSON.stringify(labError, null, 2))

  // Récupérer les appareils du laboratoire
  const { data: devices, error: devicesError } = await supabaseAdmin
    .from('devices')
    .select(`
      *,
      laboratory:laboratories(id, name)
    `)
    .eq('laboratory_id', labId)
    .order('created_at', { ascending: false })

  console.log('Devices:', devices?.length || 0, 'Error:', devicesError)

  // Récupérer les membres du laboratoire
  const { data: members, error: membersError } = await supabaseAdmin
    .from('user_laboratories')
    .select(`
      *,
      user:profiles(id, full_name, email, avatar_url)
    `)
    .eq('laboratory_id', labId)

  console.log('Members:', members?.length || 0, 'Error:', membersError)

  return (
    <ManufacturerTempAccessContent
      user={user}
      profile={profile}
      sessionId={sessionId}
      sessionExpiresAt={session.expires_at}
      timeRemainingMinutes={session.time_remaining_minutes}
      laboratory={laboratory}
      devices={devices || []}
      members={members || []}
    />
  )
}
