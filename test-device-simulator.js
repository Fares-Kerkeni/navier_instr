/**
 * Simulateur d'appareil MQTT pour tester le déploiement de configurations
 *
 * Ce script simule un appareil IoT qui :
 * 1. Se connecte au broker MQTT
 * 2. S'abonne au topic de configuration
 * 3. Reçoit les notifications de configuration
 * 4. Télécharge le fichier .bin
 * 5. Envoie une réponse de confirmation
 */

const mqtt = require('mqtt')
const https = require('https')
const http = require('http')
const fs = require('fs')
const path = require('path')

// Configuration
const DEVICE_SERIAL_NUMBER = 'test' // Doit correspondre au serial_number dans la base de données
const MQTT_BROKER_URL = 'mqtt://localhost:1883'
const CONFIG_TOPIC = `v1/devices/${DEVICE_SERIAL_NUMBER}/config`
const RESPONSE_TOPIC = `v1/devices/${DEVICE_SERIAL_NUMBER}/config/response`
const DOWNLOAD_DIR = path.join(__dirname, 'downloaded-configs')

// Créer le répertoire de téléchargement
if (!fs.existsSync(DOWNLOAD_DIR)) {
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true })
}

console.log('🚀 Démarrage du simulateur d\'appareil...')
console.log(`📱 Numéro de série: ${DEVICE_SERIAL_NUMBER}`)
console.log(`🔌 Broker MQTT: ${MQTT_BROKER_URL}`)

// Connexion au broker MQTT
const client = mqtt.connect(MQTT_BROKER_URL, {
  clientId: `device_${DEVICE_SERIAL_NUMBER}_${Date.now()}`,
  clean: true,
  reconnectPeriod: 5000,
})

client.on('connect', () => {
  console.log('✅ Connecté au broker MQTT')

  // S'abonner au topic de configuration
  client.subscribe(CONFIG_TOPIC, (err) => {
    if (err) {
      console.error('❌ Erreur lors de l\'abonnement:', err)
    } else {
      console.log(`✅ Abonné au topic: ${CONFIG_TOPIC}`)
      console.log('⏳ En attente de configurations...\n')
    }
  })
})

client.on('error', (err) => {
  console.error('❌ Erreur MQTT:', err)
})

client.on('offline', () => {
  console.log('⚠️  Déconnecté du broker MQTT')
})

client.on('reconnect', () => {
  console.log('🔄 Tentative de reconnexion...')
})

// Recevoir les messages de configuration
client.on('message', async (topic, message) => {
  if (topic !== CONFIG_TOPIC) return

  console.log('\n📩 Nouvelle configuration reçue!')

  try {
    const payload = JSON.parse(message.toString())
    console.log('📦 Détails de la configuration:')
    console.log(`   - ID déploiement: ${payload.deployment_id}`)
    console.log(`   - Version: ${payload.version}`)
    console.log(`   - Taille du fichier: ${(payload.file_size / 1024).toFixed(2)} KB`)
    console.log(`   - Hash: ${payload.file_hash}`)
    console.log(`   - URL: ${payload.file_url}\n`)

    // Étape 1: Envoyer une réponse "acknowledged"
    sendResponse(payload.deployment_id, 'acknowledged', 'Configuration reçue, téléchargement en cours...')

    // Étape 2: Télécharger le fichier
    console.log('⬇️  Téléchargement du fichier de configuration...')
    const filename = `config_v${payload.version}_${Date.now()}.bin`
    const filepath = path.join(DOWNLOAD_DIR, filename)

    await downloadFile(payload.file_url, filepath)

    console.log(`✅ Fichier téléchargé: ${filepath}`)
    const fileSize = fs.statSync(filepath).size
    console.log(`📊 Taille téléchargée: ${(fileSize / 1024).toFixed(2)} KB`)

    // Vérification de la taille (optionnel)
    if (fileSize !== payload.file_size) {
      throw new Error(`Taille du fichier incorrecte: attendu ${payload.file_size}, reçu ${fileSize}`)
    }

    // Étape 3: Simuler l'application de la configuration
    console.log('⚙️  Application de la configuration...')
    await new Promise(resolve => setTimeout(resolve, 2000)) // Simuler un délai

    // Étape 4: Envoyer une réponse "applied"
    sendResponse(
      payload.deployment_id,
      'applied',
      `Configuration v${payload.version} appliquée avec succès`,
      { applied_at: new Date().toISOString(), file_size: fileSize }
    )

    console.log('✅ Configuration appliquée avec succès!\n')
    console.log('⏳ En attente de la prochaine configuration...\n')

  } catch (error) {
    console.error('❌ Erreur lors du traitement de la configuration:', error.message)

    // Envoyer une réponse d'erreur
    try {
      const payload = JSON.parse(message.toString())
      sendResponse(
        payload.deployment_id,
        'failed',
        `Erreur: ${error.message}`
      )
    } catch (parseError) {
      console.error('❌ Impossible d\'envoyer la réponse d\'erreur')
    }
  }
})

/**
 * Envoie une réponse au serveur sur le topic de réponse
 */
function sendResponse(deploymentId, status, message, metadata = {}) {
  const response = {
    deployment_id: deploymentId,
    device_serial: DEVICE_SERIAL_NUMBER,
    status,
    message,
    timestamp: new Date().toISOString(),
    metadata,
  }

  client.publish(RESPONSE_TOPIC, JSON.stringify(response), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Erreur lors de l\'envoi de la réponse:', err)
    } else {
      console.log(`📤 Réponse envoyée: ${status} - ${message}`)
    }
  })
}

/**
 * Télécharge un fichier depuis une URL
 */
function downloadFile(url, filepath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http
    const file = fs.createWriteStream(filepath)

    protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Échec du téléchargement: ${response.statusCode}`))
        return
      }

      response.pipe(file)

      file.on('finish', () => {
        file.close()
        resolve()
      })
    }).on('error', (err) => {
      fs.unlink(filepath, () => {}) // Supprimer le fichier partiel
      reject(err)
    })

    file.on('error', (err) => {
      fs.unlink(filepath, () => {})
      reject(err)
    })
  })
}

// Gestion de la fermeture propre
process.on('SIGINT', () => {
  console.log('\n👋 Fermeture du simulateur...')
  client.end()
  process.exit(0)
})

console.log('\n💡 Pour tester:')
console.log('   1. Assurez-vous que le broker MQTT est démarré')
console.log('   2. Uploadez une configuration via l\'interface web')
console.log('   3. Déployez la configuration vers l\'appareil TEST')
console.log('   4. Observez les logs ici pour voir le processus\n')
