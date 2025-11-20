import { createClient } from '@supabase/supabase-js'
import mqtt from 'mqtt'

// Configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const MQTT_BROKER_URL = 'mqtt://localhost:1883'

console.log('🔧 Test de déploiement de configuration\n')

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Variables d\'environnement manquantes!')
  console.error('NEXT_PUBLIC_SUPABASE_URL:', SUPABASE_URL ? 'OK' : 'MISSING')
  console.error('SUPABASE_SERVICE_ROLE_KEY:', SUPABASE_SERVICE_ROLE_KEY ? 'OK' : 'MISSING')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

async function testDeployConfig() {
  try {
    // 1. Récupérer un déploiement pending
    console.log('📋 Recherche d\'un déploiement en attente...')
    const { data: deployments, error: deploymentsError } = await supabase
      .from('device_config_deployments')
      .select('id, device_id, config_version_id, status')
      .eq('status', 'pending')
      .limit(1)

    if (deploymentsError) {
      throw new Error(`Erreur DB: ${deploymentsError.message}`)
    }

    if (!deployments || deployments.length === 0) {
      console.log('⚠️  Aucun déploiement en attente trouvé')
      return
    }

    const deployment = deployments[0]
    console.log('✅ Déploiement trouvé:', deployment.id)

    // 2. Récupérer l'appareil
    console.log('\n📱 Récupération des infos de l\'appareil...')
    const { data: device, error: deviceError } = await supabase
      .from('devices')
      .select('id, serial_number')
      .eq('id', deployment.device_id)
      .single()

    if (deviceError || !device) {
      throw new Error('Appareil introuvable')
    }

    console.log('✅ Appareil:', device.serial_number)

    // 3. Récupérer la config version
    console.log('\n⚙️  Récupération de la configuration...')
    const { data: configVersion, error: configError } = await supabase
      .from('device_config_versions')
      .select('*')
      .eq('id', deployment.config_version_id)
      .single()

    if (configError || !configVersion) {
      throw new Error('Configuration introuvable')
    }

    console.log('✅ Config version:', configVersion.version)
    console.log('   File path:', configVersion.file_path)

    // 4. Générer URL signée
    console.log('\n🔗 Génération de l\'URL signée...')
    const { data: signedUrlData, error: urlError } = await supabase.storage
      .from('device-configs')
      .createSignedUrl(configVersion.file_path, 3600)

    if (urlError || !signedUrlData) {
      throw new Error(`Erreur URL signée: ${urlError?.message || 'Unknown'}`)
    }

    console.log('✅ URL signée générée')

    // 5. Mettre à jour le statut
    console.log('\n📝 Mise à jour du statut en "sending"...')
    await supabase
      .from('device_config_deployments')
      .update({
        status: 'sending',
        sent_at: new Date().toISOString()
      })
      .eq('id', deployment.id)

    console.log('✅ Statut mis à jour')

    // 6. Créer le payload MQTT
    const payload = {
      deployment_id: deployment.id,
      config_version_id: deployment.config_version_id,
      version: configVersion.version,
      file_url: signedUrlData.signedUrl,
      file_hash: configVersion.file_hash || '',
      file_size: configVersion.file_size || 0,
      metadata: configVersion.config_metadata || {}
    }

    console.log('\n📦 Payload MQTT créé')

    // 7. Envoyer via MQTT
    console.log('\n🔌 Connexion au broker MQTT...')
    const client = mqtt.connect(MQTT_BROKER_URL, {
      clientId: `test-config-sender-${Date.now()}`,
      clean: true
    })

    await new Promise((resolve, reject) => {
      client.on('connect', () => {
        console.log('✅ Connecté au broker MQTT')

        const topic = `v1/devices/${device.serial_number}/config`
        console.log(`\n📤 Envoi sur le topic: ${topic}`)

        client.publish(topic, JSON.stringify(payload), { qos: 1 }, async (err) => {
          if (err) {
            console.error('❌ Erreur d\'envoi MQTT:', err)
            reject(err)
          } else {
            console.log('✅ Message MQTT envoyé!')

            // Mettre à jour le statut en "sent"
            console.log('\n📝 Mise à jour du statut en "sent"...')
            await supabase
              .from('device_config_deployments')
              .update({ status: 'sent' })
              .eq('id', deployment.id)

            console.log('✅ Statut mis à jour en "sent"')

            client.end()
            resolve()
          }
        })
      })

      client.on('error', (err) => {
        console.error('❌ Erreur de connexion MQTT:', err)
        reject(err)
      })
    })

    console.log('\n✅ SUCCÈS! Configuration déployée avec succès!')
    console.log('\n📊 Vérifiez:')
    console.log('   1. Le simulateur devrait afficher la réception')
    console.log('   2. La base de données devrait montrer status="sent" ou "applied"')

  } catch (error) {
    console.error('\n❌ ERREUR:', error.message)
    console.error(error)
  } finally {
    process.exit(0)
  }
}

testDeployConfig()
