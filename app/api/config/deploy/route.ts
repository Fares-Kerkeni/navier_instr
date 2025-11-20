import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { deployConfiguration } from '@/lib/mqtt/config-sender'

export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const { device_id, device_ids, config_version_id, scheduled_at } = body

    // Support pour déploiement unique ou multiple
    const deviceIdsArray = device_ids || (device_id ? [device_id] : [])

    // Validation
    if (deviceIdsArray.length === 0 || !config_version_id) {
      return NextResponse.json(
        { error: 'device_id(s) et config_version_id requis' },
        { status: 400 }
      )
    }

    // Vérifier l'accès utilisateur (fabricant ou admin)
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'

    // Récupérer la version de configuration
    const { data: configVersion, error: versionError } = await supabaseAdmin
      .from('device_config_versions')
      .select('*')
      .eq('id', config_version_id)
      .single()

    if (versionError || !configVersion) {
      return NextResponse.json(
        { error: 'Version de configuration introuvable' },
        { status: 404 }
      )
    }

    // Récupérer tous les appareils
    const { data: devices, error: devicesError } = await supabaseAdmin
      .from('devices')
      .select('id, serial_number, manufacturer_id, model, name')
      .in('id', deviceIdsArray)

    if (devicesError || !devices || devices.length === 0) {
      return NextResponse.json(
        { error: 'Aucun appareil trouvé' },
        { status: 404 }
      )
    }

    // Vérifier l'accès pour chaque appareil
    const manufacturerIds = [...new Set(devices.map(d => d.manufacturer_id))]

    // Vérifier que la config appartient au même fabricant que les appareils
    if (!manufacturerIds.includes(configVersion.manufacturer_id)) {
      return NextResponse.json(
        { error: 'La configuration ne correspond pas au fabricant des appareils' },
        { status: 400 }
      )
    }

    if (!isAdmin) {
      // Vérifier que l'utilisateur a accès à tous les fabricants des appareils
      const { data: userManufacturers } = await supabaseAdmin
        .from('user_manufacturers')
        .select('manufacturer_id')
        .eq('user_id', user.id)
        .in('manufacturer_id', manufacturerIds)

      const authorizedManufacturerIds = userManufacturers?.map(um => um.manufacturer_id) || []

      const unauthorizedManufacturers = manufacturerIds.filter(
        id => !authorizedManufacturerIds.includes(id)
      )

      if (unauthorizedManufacturers.length > 0) {
        return NextResponse.json(
          { error: 'Accès refusé à certains appareils' },
          { status: 403 }
        )
      }
    }

    // Créer les déploiements pour tous les appareils
    const deploymentRecords = devices.map(device => ({
      device_id: device.id,
      config_version_id,
      status: 'pending',
      mqtt_topic: `v1/devices/${device.serial_number}/config`,
      mqtt_message_id: `config-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      scheduled_at: scheduled_at || new Date().toISOString(),
      deployed_by: user.id,
      metadata: {
        device_serial: device.serial_number,
        config_version: configVersion.version
      }
    }))

    const { data: deployments, error: deploymentsError } = await supabaseAdmin
      .from('device_config_deployments')
      .insert(deploymentRecords)
      .select('id, device_id, status')

    if (deploymentsError) {
      console.error('Deployments error:', deploymentsError)
      return NextResponse.json(
        { error: `Erreur lors de la création des déploiements: ${deploymentsError.message}` },
        { status: 500 }
      )
    }

    // Envoyer les messages MQTT en arrière-plan pour chaque appareil
    deployments.forEach((deployment) => {
      // Appeler l'API send-mqtt pour chaque déploiement
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/config/send-mqtt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ deployment_id: deployment.id })
      })
        .then(res => res.json())
        .then(result => {
          if (result.success) {
            console.log(`✅ Config sent to deployment ${deployment.id}`)
          } else {
            console.error(`❌ Failed to send config to deployment ${deployment.id}:`, result.error)
          }
        })
        .catch((error) => {
          console.error(`❌ Error calling send-mqtt for deployment ${deployment.id}:`, error)
        })
    })

    return NextResponse.json(
      {
        success: true,
        data: deployments,
        count: deployments.length,
        message: `${deployments.length} déploiement(s) créé(s) et envoi en cours`
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur inattendue' },
      { status: 500 }
    )
  }
}

// GET pour récupérer l'historique des déploiements
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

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

    const { searchParams } = new URL(request.url)
    const device_id = searchParams.get('device_id')
    const config_version_id = searchParams.get('config_version_id')
    const status = searchParams.get('status')

    // Construire la requête de base
    let query = supabaseAdmin
      .from('device_config_deployments')
      .select('*')
      .order('created_at', { ascending: false })

    if (device_id) {
      query = query.eq('device_id', device_id)
    }

    if (config_version_id) {
      query = query.eq('config_version_id', config_version_id)
    }

    if (status) {
      query = query.eq('status', status)
    }

    const { data: deployments, error } = await query

    if (error) {
      console.error('Query error:', error)
      return NextResponse.json(
        { error: 'Erreur lors de la récupération des déploiements' },
        { status: 500 }
      )
    }

    if (!deployments || deployments.length === 0) {
      return NextResponse.json({
        success: true,
        data: []
      })
    }

    // Récupérer les IDs pour les JOINs manuels
    const deviceIds = [...new Set(deployments.map(d => d.device_id).filter(Boolean))]
    const configVersionIds = [...new Set(deployments.map(d => d.config_version_id).filter(Boolean))]
    const deployerIds = [...new Set(deployments.map(d => d.deployed_by).filter(Boolean))]

    // Récupérer les données liées en parallèle
    const [devicesResult, configVersionsResult, deployersResult] = await Promise.all([
      deviceIds.length > 0
        ? supabaseAdmin.from('devices').select('id, name, serial_number, status').in('id', deviceIds)
        : Promise.resolve({ data: [] }),
      configVersionIds.length > 0
        ? supabaseAdmin.from('device_config_versions').select('id, version, version_name, file_name').in('id', configVersionIds)
        : Promise.resolve({ data: [] }),
      deployerIds.length > 0
        ? supabaseAdmin.from('profiles').select('id, full_name, email').in('id', deployerIds)
        : Promise.resolve({ data: [] })
    ])

    // Créer des maps pour les JOINs
    const devicesMap = Object.fromEntries((devicesResult.data || []).map(d => [d.id, d]))
    const configVersionsMap = Object.fromEntries((configVersionsResult.data || []).map(cv => [cv.id, cv]))
    const deployersMap = Object.fromEntries((deployersResult.data || []).map(p => [p.id, p]))

    // Joindre les données manuellement
    const enrichedDeployments = deployments.map(deployment => ({
      ...deployment,
      device: devicesMap[deployment.device_id] || null,
      config_version: configVersionsMap[deployment.config_version_id] || null,
      deployer: deployersMap[deployment.deployed_by] || null
    }))

    return NextResponse.json({
      success: true,
      data: enrichedDeployments
    })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur inattendue' },
      { status: 500 }
    )
  }
}
