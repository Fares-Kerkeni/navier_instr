import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { DevicesConfigView } from '@/components/manufacturer/devices-config-view'
import { ConfigPageWrapper } from '@/components/manufacturer/config-page-wrapper'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'
import { DeviceWithConfig } from '@/lib/types/config.types'

export const dynamic = 'force-dynamic'

export default async function DevicesConfigsPage() {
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

  // Récupérer les appareils avec leur configuration
  const { data: devicesData, error: devicesError } = await supabaseAdmin
    .rpc('get_devices_with_config', { p_manufacturer_id: manufacturerId })

  if (devicesError) {
    console.error('Error fetching devices:', devicesError)
    return (
      <div className="p-8">
        <Card className="border-red-500/50 bg-red-500/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <CardTitle>Erreur de chargement</CardTitle>
            </div>
            <CardDescription>
              Impossible de charger les appareils
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Erreur: {devicesError.message}
            </p>
            <p className="text-sm text-muted-foreground">
              Assurez-vous que la migration SQL <code className="bg-muted px-1.5 py-0.5 rounded">010_simplify_config_system.sql</code> a été exécutée.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const devices: DeviceWithConfig[] = (devicesData || []).map((d: any) => ({
    device_id: d.device_id,
    serial_number: d.serial_number,
    model_name: d.model_name,
    location_name: d.location_name,
    current_config_version_id: d.current_config_version_id,
    config_version: d.config_version,
    config_version_name: d.config_version_name,
    is_stable: d.is_stable,
  }))

  // Récupérer la liste unique des modèles pour le filtre
  const uniqueModels = Array.from(new Set(devices.map(d => d.model_name))).sort()

  return (
    <ConfigPageWrapper user={user} profile={profile} currentPage="manufacturer/devices/configs">
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Appareils et configurations</h1>
          <p className="text-muted-foreground">
            Vue d'ensemble de tous vos appareils et leurs configurations actuelles
          </p>
        </div>

        <DevicesConfigView
          devices={devices}
          availableModels={uniqueModels}
          manufacturerId={manufacturerId}
        />
      </div>
    </ConfigPageWrapper>
  )
}
