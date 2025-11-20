import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { DeploymentsHistory } from '@/components/manufacturer/deployments-history'
import { ConfigPageWrapper } from '@/components/manufacturer/config-page-wrapper'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'

export default async function DeploymentsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'manufacturer' && profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  // Utiliser SERVICE ROLE pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: userManufacturer, error: umError } = await supabaseAdmin
    .from('user_manufacturers')
    .select('manufacturer_id')
    .eq('user_id', user.id)
    .single()

  if (!userManufacturer || umError) {
    return (
      <div className="p-8">
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-500" />
              <CardTitle>Configuration requise</CardTitle>
            </div>
            <CardDescription>
              Vous n'êtes associé à aucun fabricant.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              L'association devrait déjà être configurée. Essayez de recharger la page ou contactez un administrateur.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <ConfigPageWrapper user={user} profile={profile} currentPage="manufacturer/deployments">
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Historique des déploiements</h1>
          <p className="text-muted-foreground">
            Suivez l'état des déploiements de configurations sur vos appareils
          </p>
        </div>

        <DeploymentsHistory manufacturerId={userManufacturer.manufacturer_id} />
      </div>
    </ConfigPageWrapper>
  )
}
