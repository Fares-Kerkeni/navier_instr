import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import mqtt from 'mqtt'

/**
 * API interne pour envoyer une configuration via MQTT
 * Cette route est appelée uniquement par d'autres API routes (deploy, retry-pending)
 * Elle n'a pas besoin d'authentification utilisateur car elle utilise Service Role
 */
export async function POST(request: NextRequest) {
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  try {
    const body = await request.json()
    const { deployment_id } = body

    if (!deployment_id) {
      return NextResponse.json(
        { error: 'deployment_id requis' },
        { status: 400 }
      )
    }

    console.log(`[send-mqtt] Processing deployment ${deployment_id}`)

    // Récupérer le déploiement
    const { data: deployment, error: deploymentError } = await supabaseAdmin
      .from('device_config_deployments')
      .select('*, device_id, config_version_id')
      .eq('id', deployment_id)
      .single()

    if (deploymentError || !deployment) {
      console.error('[send-mqtt] Deployment not found:', deploymentError)
      return NextResponse.json(
        { error: 'Déploiement introuvable' },
        { status: 404 }
      )
    }

    // Récupérer l'appareil
    const { data: device, error: deviceError } = await supabaseAdmin
      .from('devices')
      .select('id, serial_number')
      .eq('id', deployment.device_id)
      .single()

    if (deviceError || !device) {
      console.error('[send-mqtt] Device not found:', deviceError)
      return NextResponse.json(
        { error: 'Appareil introuvable' },
        { status: 404 }
      )
    }

    console.log(`[send-mqtt] Device found: ${device.serial_number}`)

    // Récupérer la version de configuration
    const { data: configVersion, error: configError } = await supabaseAdmin
      .from('device_config_versions')
      .select('*')
      .eq('id', deployment.config_version_id)
      .single()

    if (configError || !configVersion) {
      console.error('[send-mqtt] Config version not found:', configError)
      return NextResponse.json(
        { error: 'Configuration introuvable' },
        { status: 404 }
      )
    }

    console.log(`[send-mqtt] Config version found: ${configVersion.version}`)

    // Générer une URL signée
    const { data: signedUrlData, error: urlError } = await supabaseAdmin.storage
      .from('device-configs')
      .createSignedUrl(configVersion.file_path, 3600)

    if (urlError || !signedUrlData) {
      console.error('[send-mqtt] Failed to generate signed URL:', urlError)
      return NextResponse.json(
        { error: 'Impossible de générer l\'URL de téléchargement' },
        { status: 500 }
      )
    }

    console.log('[send-mqtt] Signed URL generated')

    // Mettre à jour le statut en "sending"
    await supabaseAdmin
      .from('device_config_deployments')
      .update({
        status: 'sending',
        sent_at: new Date().toISOString()
      })
      .eq('id', deployment_id)

    console.log('[send-mqtt] Status updated to sending')

    // Créer le payload MQTT
    const payload = {
      deployment_id: deployment_id,
      config_version_id: deployment.config_version_id,
      version: configVersion.version,
      file_url: signedUrlData.signedUrl,
      file_hash: configVersion.file_hash || '',
      file_size: configVersion.file_size || 0,
      metadata: configVersion.config_metadata || {}
    }

    console.log('[send-mqtt] Connecting to MQTT broker...')

    // Envoyer via MQTT de manière synchrone
    const sent = await new Promise<boolean>((resolve, reject) => {
      const client = mqtt.connect(process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883', {
        clientId: `config-sender-${Date.now()}`,
        clean: true,
        connectTimeout: 5000
      })

      const timeout = setTimeout(() => {
        client.end()
        reject(new Error('MQTT connection timeout'))
      }, 10000)

      client.on('connect', () => {
        clearTimeout(timeout)
        console.log('[send-mqtt] Connected to MQTT broker')

        const topic = `v1/devices/${device.serial_number}/config`
        console.log(`[send-mqtt] Publishing to topic: ${topic}`)

        client.publish(topic, JSON.stringify(payload), { qos: 1 }, async (err) => {
          if (err) {
            console.error('[send-mqtt] MQTT publish error:', err)
            client.end()
            reject(err)
          } else {
            console.log('[send-mqtt] Message published successfully')

            // Mettre à jour le statut en "sent"
            await supabaseAdmin
              .from('device_config_deployments')
              .update({ status: 'sent' })
              .eq('id', deployment_id)

            console.log('[send-mqtt] Status updated to sent')

            client.end()
            resolve(true)
          }
        })
      })

      client.on('error', (err) => {
        clearTimeout(timeout)
        console.error('[send-mqtt] MQTT error:', err)
        client.end()
        reject(err)
      })
    })

    if (sent) {
      return NextResponse.json({
        success: true,
        message: 'Configuration envoyée via MQTT'
      })
    } else {
      throw new Error('Failed to send via MQTT')
    }

  } catch (error: any) {
    console.error('[send-mqtt] Error:', error)

    // Marquer le déploiement comme échoué
    const body = await request.json().catch(() => ({}))
    if (body.deployment_id) {
      await supabaseAdmin
        .from('device_config_deployments')
        .update({
          status: 'failed',
          failed_at: new Date().toISOString(),
          error_message: error.message
        })
        .eq('id', body.deployment_id)
    }

    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'envoi MQTT' },
      { status: 500 }
    )
  }
}
