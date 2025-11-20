import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModernMyLabContent } from '@/components/dashboard/modern-my-lab-content'

export default async function MyLabPage() {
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

  // Get user's laboratory membership
  const { data: userLab } = await supabase
    .from('user_laboratories')
    .select('laboratory_id, is_admin')
    .eq('user_id', user.id)
    .single()

  if (!userLab) {
    // User is not part of any laboratory
    return (
      <ModernMyLabContent
        user={user}
        profile={profile}
        laboratory={null}
        members={[]}
        inviteCodes={[]}
        isAdmin={false}
      />
    )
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

  // Get all members of the laboratory with their profiles
  const { data: members } = await supabaseAdmin
    .from('user_laboratories')
    .select(`
      user_id,
      laboratory_id,
      is_admin,
      created_at
    `)
    .eq('laboratory_id', userLab.laboratory_id)

  // Get profile info for each member
  const membersWithProfiles = await Promise.all(
    (members || []).map(async (member) => {
      const { data: memberProfile } = await supabaseAdmin
        .from('profiles')
        .select('full_name, email')
        .eq('id', member.user_id)
        .single()

      return {
        ...member,
        profile: memberProfile
      }
    })
  )

  // Get invitation codes
  const { data: inviteCodes } = await supabaseAdmin
    .from('laboratory_invites')
    .select('*')
    .eq('laboratory_id', userLab.laboratory_id)
    .order('created_at', { ascending: false })

  return (
    <ModernMyLabContent
      user={user}
      profile={profile}
      laboratory={laboratory}
      members={membersWithProfiles || []}
      inviteCodes={inviteCodes || []}
      isAdmin={userLab.is_admin}
    />
  )
}
