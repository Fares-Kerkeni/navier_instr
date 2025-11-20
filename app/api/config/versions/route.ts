import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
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

    // Utiliser Service Role pour bypasser RLS
    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Récupérer les paramètres
    const searchParams = request.nextUrl.searchParams
    const manufacturer_id = searchParams.get('manufacturer_id')
    const model_name = searchParams.get('model_name')

    if (!manufacturer_id || !model_name) {
      return NextResponse.json(
        { error: 'manufacturer_id et model_name requis' },
        { status: 400 }
      )
    }

    // Vérifier que l'utilisateur appartient au fabricant
    const { data: userManufacturer, error: userMfgError } = await supabaseAdmin
      .from('user_manufacturers')
      .select('*')
      .eq('user_id', user.id)
      .eq('manufacturer_id', manufacturer_id)
      .single()

    if (userMfgError || !userManufacturer) {
      return NextResponse.json(
        { error: 'Accès refusé à ce fabricant' },
        { status: 403 }
      )
    }

    // Récupérer les versions de configuration pour ce modèle
    const { data: versions, error: versionsError } = await supabaseAdmin
      .from('device_config_versions')
      .select('*')
      .eq('manufacturer_id', manufacturer_id)
      .eq('model_name', model_name)
      .order('created_at', { ascending: false })

    if (versionsError) {
      console.error('Error fetching versions:', versionsError)
      return NextResponse.json(
        { error: 'Erreur lors de la récupération des versions' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        versions: versions || []
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur inattendue' },
      { status: 500 }
    )
  }
}
