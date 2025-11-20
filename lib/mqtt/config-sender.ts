import mqtt from 'mqtt'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export interface ConfigDeploymentPayload {
  deployment_id: string
  config_version_id: string
  version: string
  file_url: string
  file_hash: string
  file_size: number
  metadata: Record<string, any>
}

/**
 * Service pour envoyer les configurations aux appareils via MQTT
 */
export class ConfigSender {
  private client: mqtt.MqttClient | null = null
  private brokerUrl: string

  constructor(brokerUrl?: string) {
    this.brokerUrl = brokerUrl || process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
  }

  /**
   * Se connecter au broker MQTT
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client = mqtt.connect(this.brokerUrl, {
        clientId: `config-sender-${Date.now()}`,
        clean: true,
        reconnectPeriod: 5000,
      })

      this.client.on('connect', () => {
        console.log('ConfigSender connected to MQTT broker')
        resolve()
      })

      this.client.on('error', (error) => {
        console.error('MQTT connection error:', error)
        reject(error)
      })
    })
  }

  /**
   * Déconnecter du broker MQTT
   */
  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (this.client) {
        this.client.end(false, {}, () => {
          console.log('ConfigSender disconnected from MQTT broker')
          resolve()
        })
      } else {
        resolve()
      }
    })
  }

  /**
   * Envoyer une configuration à un appareil
   */
  async sendConfigToDevice(
    serialNumber: string,
    payload: ConfigDeploymentPayload
  ): Promise<void> {
    if (!this.client || !this.client.connected) {
      throw new Error('MQTT client not connected')
    }

    const topic = `v1/devices/${serialNumber}/config`
    const message = JSON.stringify(payload)

    return new Promise((resolve, reject) => {
      this.client!.publish(topic, message, { qos: 1 }, (error) => {
        if (error) {
          console.error('Error publishing config:', error)
          reject(error)
        } else {
          console.log(`Config sent to ${serialNumber} on topic ${topic}`)
          resolve()
        }
      })
    })
  }

  /**
   * S'abonner aux réponses des appareils
   */
  async subscribeToResponses(callback: (serialNumber: string, response: any) => void): Promise<void> {
    if (!this.client || !this.client.connected) {
      throw new Error('MQTT client not connected')
    }

    const topic = 'v1/devices/+/config/response'

    return new Promise((resolve, reject) => {
      this.client!.subscribe(topic, { qos: 1 }, (error) => {
        if (error) {
          reject(error)
        } else {
          console.log(`Subscribed to ${topic}`)
          resolve()
        }
      })

      this.client!.on('message', (receivedTopic, message) => {
        if (receivedTopic.includes('/config/response')) {
          const parts = receivedTopic.split('/')
          const serialNumber = parts[2]

          try {
            const response = JSON.parse(message.toString())
            callback(serialNumber, response)
          } catch (error) {
            console.error('Error parsing config response:', error)
          }
        }
      })
    })
  }
}

/**
 * Fonction helper pour déployer une configuration
 */
export async function deployConfiguration(
  deploymentId: string,
  deviceSerialNumber: string,
  configVersionId: string
): Promise<void> {
  // Utiliser Service Role pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  try {
    console.log(`[deployConfiguration] Starting deployment ${deploymentId} for device ${deviceSerialNumber}`)

    // Récupérer les détails de la configuration
    const { data: configVersion, error: configError } = await supabaseAdmin
      .from('device_config_versions')
      .select('*')
      .eq('id', configVersionId)
      .single()

    if (configError || !configVersion) {
      console.error('[deployConfiguration] Config version not found:', configError)
      throw new Error('Configuration version not found')
    }

    console.log('[deployConfiguration] Config version found:', configVersion.version)

    // Générer une URL signée pour que l'appareil puisse télécharger le fichier
    const { data: signedUrlData, error: urlError } = await supabaseAdmin.storage
      .from('device-configs')
      .createSignedUrl(configVersion.file_path, 3600) // 1 heure

    if (urlError || !signedUrlData) {
      console.error('[deployConfiguration] Failed to generate signed URL:', urlError)
      throw new Error('Failed to generate download URL')
    }

    console.log('[deployConfiguration] Signed URL generated')

    // Mettre à jour le statut du déploiement
    await supabaseAdmin
      .from('device_config_deployments')
      .update({
        status: 'sending',
        sent_at: new Date().toISOString(),
      })
      .eq('id', deploymentId)

    console.log('[deployConfiguration] Status updated to sending')

    // Créer le payload
    const payload: ConfigDeploymentPayload = {
      deployment_id: deploymentId,
      config_version_id: configVersionId,
      version: configVersion.version,
      file_url: signedUrlData.signedUrl,
      file_hash: configVersion.file_hash || '',
      file_size: configVersion.file_size || 0,
      metadata: configVersion.config_metadata || {},
    }

    console.log('[deployConfiguration] Payload created, connecting to MQTT broker...')

    // Envoyer via MQTT
    const sender = new ConfigSender()
    await sender.connect()

    console.log('[deployConfiguration] Connected to MQTT broker')

    try {
      await sender.sendConfigToDevice(deviceSerialNumber, payload)

      console.log('[deployConfiguration] Config sent via MQTT')

      // Mettre à jour le statut
      await supabaseAdmin
        .from('device_config_deployments')
        .update({
          status: 'sent',
        })
        .eq('id', deploymentId)

      console.log('[deployConfiguration] Status updated to sent')

    } finally {
      await sender.disconnect()
      console.log('[deployConfiguration] Disconnected from MQTT broker')
    }

  } catch (error: any) {
    console.error('[deployConfiguration] Error:', error)

    // Marquer comme échoué
    await supabaseAdmin
      .from('device_config_deployments')
      .update({
        status: 'failed',
        failed_at: new Date().toISOString(),
        error_message: error.message,
      })
      .eq('id', deploymentId)

    throw error
  }
}

/**
 * Traiter la réponse d'un appareil à un déploiement de config
 */
export async function handleConfigResponse(
  deploymentId: string,
  response: {
    status: 'acknowledged' | 'applied' | 'failed'
    error?: string
    details?: any
  }
): Promise<void> {
  // Utiliser Service Role pour bypasser RLS
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const updateData: any = {
    status: response.status,
    device_response: response,
  }

  if (response.status === 'acknowledged') {
    updateData.acknowledged_at = new Date().toISOString()
  } else if (response.status === 'applied') {
    updateData.applied_at = new Date().toISOString()
    updateData.acknowledged_at = updateData.acknowledged_at || new Date().toISOString()
  } else if (response.status === 'failed') {
    updateData.failed_at = new Date().toISOString()
    updateData.error_message = response.error || 'Unknown error'
  }

  await supabaseAdmin
    .from('device_config_deployments')
    .update(updateData)
    .eq('id', deploymentId)

  // Si appliqué, mettre à jour l'appareil
  if (response.status === 'applied') {
    const { data: deployment } = await supabaseAdmin
      .from('device_config_deployments')
      .select('device_id, config_version_id')
      .eq('id', deploymentId)
      .single()

    if (deployment) {
      await supabaseAdmin
        .from('devices')
        .update({
          current_config_version_id: deployment.config_version_id,
        })
        .eq('id', deployment.device_id)
    }
  }
}
