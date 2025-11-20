import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { ModelsConfigList } from '@/components/manufacturer/models-config-list'
import { ConfigPageWrapper } from '@/components/manufacturer/config-page-wrapper'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'
import { DeviceModelSummary, DeviceConfigVersion } from '@/lib/types/config.types'

export const dynamic = 'force-dynamic'

export default async function ConfigurationsPage() {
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

  // Récupérer les modèles avec la fonction PostgreSQL
  const { data: modelsData, error: modelsError } = await supabaseAdmin
    .rpc('get_manufacturer_models', { p_manufacturer_id: manufacturerId })

  if (modelsError) {
    console.error('Error fetching models:', modelsError)
    return (
      <div className="p-8">
        <Card className="border-red-500/50 bg-red-500/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <CardTitle>Erreur de chargement</CardTitle>
            </div>
            <CardDescription>
              Impossible de charger les modèles d'appareils
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Erreur: {modelsError.message}
            </p>
            <p className="text-sm text-muted-foreground">
              Assurez-vous que la migration SQL <code className="bg-muted px-1.5 py-0.5 rounded">010_simplify_config_system.sql</code> a été exécutée.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const models: DeviceModelSummary[] = (modelsData || []).map((m: any) => ({
    model_name: m.model_name,
    manufacturer_id: manufacturerId,
    manufacturer_name: userManufacturer.manufacturers?.name || 'Fabricant',
    device_count: Number(m.device_count) || 0,
    config_versions_count: Number(m.config_versions_count) || 0,
    last_config_upload: m.last_config_upload,
  }))

  // Récupérer toutes les versions de configuration pour ces modèles
  const { data: configVersions } = await supabaseAdmin
    .from('device_config_versions')
    .select('*')
    .eq('manufacturer_id', manufacturerId)
    .order('created_at', { ascending: false })

  // Grouper les configs par model_name
  const configVersionsByModel: Record<string, DeviceConfigVersion[]> = {}
  ;(configVersions || []).forEach((config: any) => {
    if (!configVersionsByModel[config.model_name]) {
      configVersionsByModel[config.model_name] = []
    }
    configVersionsByModel[config.model_name].push(config)
  })

  return (
    <ConfigPageWrapper user={user} profile={profile} currentPage="manufacturer/configurations">
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Configurations par modèle</h1>
          <p className="text-muted-foreground">
            Gérez les configurations de vos appareils organisées par modèle
          </p>
        </div>

        <ModelsConfigList
          models={models}
          configVersionsByModel={configVersionsByModel}
          manufacturerId={manufacturerId}
        />
      </div>
    </ConfigPageWrapper>
  )
}
