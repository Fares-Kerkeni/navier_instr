import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { deployConfiguration } from '@/lib/mqtt/config-sender'

/**
 * API pour réessayer l'envoi des déploiements en attente
 * Utile quand un appareil se reconnecte et n'a pas reçu ses configs
 */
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
    const { device_id } = body

    if (!device_id) {
      return NextResponse.json(
        { error: 'device_id requis' },
        { status: 400 }
      )
    }

    // Récupérer l'appareil
    const { data: device, error: deviceError } = await supabaseAdmin
      .from('devices')
      .select('id, serial_number, manufacturer_id')
      .eq('id', device_id)
      .single()

    if (deviceError || !device) {
      return NextResponse.json(
        { error: 'Appareil introuvable' },
        { status: 404 }
      )
    }

    // Vérifier l'accès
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
        .eq('manufacturer_id', device.manufacturer_id)
        .single()

      if (!userManufacturer) {
        return NextResponse.json(
          { error: 'Accès refusé à cet appareil' },
          { status: 403 }
        )
      }
    }

    // Récupérer tous les déploiements en attente pour cet appareil
    const { data: pendingDeployments, error: deploymentsError } = await supabaseAdmin
      .from('device_config_deployments')
      .select('id, config_version_id')
      .eq('device_id', device_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })

    if (deploymentsError) {
      console.error('Error fetching pending deployments:', deploymentsError)
      return NextResponse.json(
        { error: 'Erreur lors de la récupération des déploiements' },
        { status: 500 }
      )
    }

    if (!pendingDeployments || pendingDeployments.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Aucun déploiement en attente',
        count: 0
      })
    }

    // Renvoyer chaque déploiement en attente via l'API send-mqtt
    const retryPromises = pendingDeployments.map(deployment =>
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/config/send-mqtt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ deployment_id: deployment.id })
      })
        .then(res => res.json())
        .catch(error => {
          console.error(`Failed to retry deployment ${deployment.id}:`, error)
          return { error: error.message, deployment_id: deployment.id }
        })
    )

    await Promise.all(retryPromises)

    return NextResponse.json({
      success: true,
      message: `${pendingDeployments.length} déploiement(s) renvoyé(s)`,
      count: pendingDeployments.length
    })

  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur inattendue' },
      { status: 500 }
    )
  }
}

/**
 * GET pour récupérer les déploiements en attente d'un appareil
 */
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

    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { searchParams } = new URL(request.url)
    const device_id = searchParams.get('device_id')

    if (!device_id) {
      return NextResponse.json(
        { error: 'device_id requis' },
        { status: 400 }
      )
    }

    const { data: pendingDeployments, error } = await supabaseAdmin
      .from('device_config_deployments')
      .select('id, config_version_id, created_at, scheduled_at')
      .eq('device_id', device_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Error fetching pending deployments:', error)
      return NextResponse.json(
        { error: 'Erreur lors de la récupération' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: pendingDeployments || [],
      count: pendingDeployments?.length || 0
    })

  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur inattendue' },
      { status: 500 }
    )
  }
}
