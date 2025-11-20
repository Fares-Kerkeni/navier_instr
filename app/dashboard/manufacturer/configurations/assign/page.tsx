import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ConfigAssignmentWizard } from '@/components/manufacturer/config-assignment-wizard'
import { ConfigPageWrapper } from '@/components/manufacturer/config-page-wrapper'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function AssignConfigPage() {
  const supabase = await createClient()

  // Vérifier l'authentification
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Vérifier le rôle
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

  // Récupérer le fabricant de l'utilisateur
  const { data: userManufacturer, error: umError } = await supabaseAdmin
    .from('user_manufacturers')
    .select('manufacturer_id, manufacturers(*)')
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

  const manufacturerId = userManufacturer.manufacturer_id

  // Récupérer les modèles
  const { data: modelsData } = await supabaseAdmin
    .rpc('get_manufacturer_models', { p_manufacturer_id: manufacturerId })

  const models = (modelsData || []).map((m: any) => m.model_name)

  return (
    <ConfigPageWrapper user={user} profile={profile} currentPage="manufacturer/configurations/assign">
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Assigner une configuration</h1>
          <p className="text-muted-foreground">
            Sélectionnez un modèle, une version de configuration et les appareils cibles
          </p>
        </div>

        <ConfigAssignmentWizard
          manufacturerId={manufacturerId}
          availableModels={models}
          userId={user.id}
        />
      </div>
    </ConfigPageWrapper>
  )
}
