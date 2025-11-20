import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ versionId: string }> }
) {
  try {
    const supabase = await createClient()

    // Vérifier l'authentification
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    const { versionId } = await params

    // Utiliser Service Role pour récupérer la config (bypass RLS)
    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Récupérer la version de configuration
    const { data: configVersion, error: versionError } = await supabaseAdmin
      .from('device_config_versions')
      .select('*')
      .eq('id', versionId)
      .single()

    if (versionError || !configVersion) {
      return NextResponse.json(
        { error: 'Version de configuration introuvable' },
        { status: 404 }
      )
    }

    // Vérifier l'accès (fabricant ou admin)
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'

    if (!isAdmin) {
      const { data: userManufacturer } = await supabaseAdmin
        .from('user_manufacturers')
        .select('*')
        .eq('user_id', user.id)
        .eq('manufacturer_id', configVersion.manufacturer_id)
        .single()

      if (!userManufacturer) {
        return NextResponse.json(
          { error: 'Accès refusé' },
          { status: 403 }
        )
      }
    }

    // Générer une URL signée pour télécharger le fichier (valide 1 heure)
    const { data: signedUrlData, error: urlError } = await supabaseAdmin.storage
      .from('device-configs')
      .createSignedUrl(configVersion.file_path, 3600)

    if (urlError || !signedUrlData) {
      console.error('Signed URL error:', urlError)
      return NextResponse.json(
        { error: 'Impossible de générer l\'URL de téléchargement' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        url: signedUrlData.signedUrl,
        file_name: configVersion.file_name,
        file_size: configVersion.file_size,
        version: configVersion.version,
        expires_in: 3600
      }
    })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur inattendue' },
      { status: 500 }
    )
  }
}
