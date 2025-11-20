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

    // Récupérer les appareils de ce modèle
    const { data: devices, error: devicesError } = await supabaseAdmin
      .from('devices')
      .select('id, serial_number, model, name, current_config_version_id')
      .eq('manufacturer_id', manufacturer_id)
      .eq('model', model_name)
      .order('serial_number', { ascending: true })

    if (devicesError) {
      console.error('Error fetching devices:', devicesError)
      return NextResponse.json(
        { error: 'Erreur lors de la récupération des appareils' },
        { status: 500 }
      )
    }

    // Récupérer les configurations pour les appareils qui en ont une
    const deviceIdsWithConfig = devices
      ?.filter(d => d.current_config_version_id)
      .map(d => d.current_config_version_id) || []

    let configVersionsMap: Record<string, any> = {}

    if (deviceIdsWithConfig.length > 0) {
      const { data: configVersions } = await supabaseAdmin
        .from('device_config_versions')
        .select('id, version, version_name, is_stable')
        .in('id', deviceIdsWithConfig)

      if (configVersions) {
        configVersionsMap = Object.fromEntries(
          configVersions.map(cv => [cv.id, cv])
        )
      }
    }

    // Formatter les données
    const formattedDevices = (devices || []).map((d: any) => {
      const config = d.current_config_version_id
        ? configVersionsMap[d.current_config_version_id]
        : null

      return {
        device_id: d.id,
        serial_number: d.serial_number,
        model_name: d.model,
        location_name: d.name || d.serial_number,
        current_config_version_id: d.current_config_version_id,
        config_version: config?.version || null,
        config_version_name: config?.version_name || null,
        is_stable: config?.is_stable || null,
      }
    })

    return NextResponse.json(
      {
        success: true,
        devices: formattedDevices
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
