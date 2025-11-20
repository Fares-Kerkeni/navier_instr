import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { DeviceManagementPageContent } from '@/components/dashboard/device-management-page-content'

export default async function DeviceManagePage() {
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
      <div className="min-h-screen bg-gray-50">
        <DeviceManagementPageContent
          user={user}
          profile={profile}
          availableDevices={[]}
          importedDevices={[]}
          isAdmin={false}
          laboratoryId={null}
        />
      </div>
    )
  }

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Get available devices (from manufacturer, not assigned to any lab)
  const { data: availableDevices } = await supabaseAdmin
    .from('devices')
    .select('*')
    .is('laboratory_id', null)
    .order('serial_number', { ascending: true })

  // Get imported devices (assigned to this laboratory)
  const { data: importedDevices } = await supabaseAdmin
    .from('devices')
    .select('*')
    .eq('laboratory_id', userLab.laboratory_id)
    .order('serial_number', { ascending: true })

  return (
    <div className="min-h-screen bg-gray-50">
      <DeviceManagementPageContent
        user={user}
        profile={profile}
        availableDevices={availableDevices || []}
        importedDevices={importedDevices || []}
        isAdmin={userLab.is_admin}
        laboratoryId={userLab.laboratory_id}
      />
    </div>
  )
}
