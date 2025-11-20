#!/usr/bin/env node

/**
 * Simulateur d'appareil TEST pour tester le déploiement de configurations
 *
 * Ce script étend le simulateur existant pour supporter le déploiement de configs .bin
 * Il écoute sur les topics de configuration et télécharge les fichiers .bin
 *
 * Usage:
 *   node scripts/test-config-deployment.js [serial_number]
 *
 * Exemple:
 *   node scripts/test-config-deployment.js TEST
 */

const mqtt = require('mqtt')
const https = require('https')
const http = require('http')
const fs = require('fs')
const path = require('path')

// Configuration
const BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
const SERIAL_NUMBER = process.argv[2] || 'TEST'
const DOWNLOAD_DIR = path.join(__dirname, '../downloaded-configs')

// Créer le répertoire de téléchargement
if (!fs.existsSync(DOWNLOAD_DIR)) {
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true })
}

console.log('\n' + '='.repeat(60))
console.log('🎯 Simulateur d\'appareil pour test de configuration')
console.log('='.repeat(60))
console.log(`📱 Numéro de série: ${SERIAL_NUMBER}`)
console.log(`🔌 Broker MQTT: ${BROKER_URL}`)
console.log(`📂 Dossier de téléchargement: ${DOWNLOAD_DIR}`)
console.log('='.repeat(60) + '\n')

// Topics MQTT
const CONFIG_TOPIC = `v1/devices/${SERIAL_NUMBER}/config`
const RESPONSE_TOPIC = `v1/devices/${SERIAL_NUMBER}/config/response`
const DATA_TOPIC = `devices/${SERIAL_NUMBER}/data`
const STATUS_TOPIC = `devices/${SERIAL_NUMBER}/status`

// Connexion au broker MQTT
const client = mqtt.connect(BROKER_URL, {
  clientId: `device_${SERIAL_NUMBER}_${Date.now()}`,
  clean: true,
  reconnectPeriod: 5000,
})

client.on('connect', () => {
  console.log('✅ Connecté au broker MQTT')

  // S'abonner aux topics de configuration (nouveau système)
  client.subscribe(CONFIG_TOPIC, { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Erreur lors de l\'abonnement au topic config:', err)
    } else {
      console.log(`✅ Abonné au topic: ${CONFIG_TOPIC}`)
    }
  })

  // Envoyer le statut initial
  sendStatus('online')

  console.log('\n⏳ En attente de configurations...')
  console.log('💡 Pour tester:')
  console.log('   1. Connectez-vous à http://localhost:3000')
  console.log('   2. Allez dans Configurations → Assigner')
  console.log('   3. Déployez une config vers l\'appareil ' + SERIAL_NUMBER)
  console.log('')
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

// Recevoir les messages
client.on('message', async (topic, message) => {
  // Gérer les configurations
  if (topic === CONFIG_TOPIC) {
    await handleConfigMessage(message)
  }
})

/**
 * Traiter un message de configuration
 */
async function handleConfigMessage(message) {
  console.log('\n' + '─'.repeat(60))
  console.log('📩 NOUVELLE CONFIGURATION REÇUE!')
  console.log('─'.repeat(60))

  try {
    const payload = JSON.parse(message.toString())

    console.log('📦 Détails:')
    console.log(`   • ID déploiement: ${payload.deployment_id}`)
    console.log(`   • Version: ${payload.version}`)
    console.log(`   • Nom: ${payload.metadata?.version_name || 'N/A'}`)
    console.log(`   • Taille: ${(payload.file_size / 1024).toFixed(2)} KB`)
    console.log(`   • Hash: ${payload.file_hash}`)
    console.log(`   • Stable: ${payload.metadata?.is_stable ? 'Oui' : 'Non'}`)
    console.log(`   • URL: ${payload.file_url.substring(0, 50)}...`)
    console.log('')

    // Étape 1: Envoyer accusé de réception
    console.log('📤 Envoi de l\'accusé de réception...')
    sendResponse(payload.deployment_id, 'acknowledged', 'Configuration reçue, téléchargement en cours')

    // Étape 2: Télécharger le fichier
    console.log('⬇️  Téléchargement du fichier de configuration...')
    const filename = `config_v${payload.version}_${SERIAL_NUMBER}_${Date.now()}.bin`
    const filepath = path.join(DOWNLOAD_DIR, filename)

    await downloadFile(payload.file_url, filepath)

    const fileSize = fs.statSync(filepath).size
    console.log(`✅ Fichier téléchargé: ${filename}`)
    console.log(`📊 Taille: ${(fileSize / 1024).toFixed(2)} KB`)

    // Vérification de la taille
    if (fileSize !== payload.file_size) {
      throw new Error(`Taille incorrecte: attendu ${payload.file_size}, reçu ${fileSize}`)
    }

    // Étape 3: Simuler l'application de la configuration
    console.log('⚙️  Application de la configuration...')
    console.log('   (Simulation: attente de 2 secondes)')
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Étape 4: Envoyer confirmation d'application
    console.log('📤 Envoi de la confirmation d\'application...')
    sendResponse(
      payload.deployment_id,
      'applied',
      `Configuration v${payload.version} appliquée avec succès`,
      {
        applied_at: new Date().toISOString(),
        file_size: fileSize,
        file_path: filepath,
        device_serial: SERIAL_NUMBER,
      }
    )

    console.log('✅ CONFIGURATION APPLIQUÉE AVEC SUCCÈS!')
    console.log('─'.repeat(60))
    console.log('')
    console.log('⏳ En attente de la prochaine configuration...\n')

  } catch (error) {
    console.error('\n❌ ERREUR lors du traitement:')
    console.error(`   ${error.message}`)
    console.error('')

    // Envoyer une réponse d'erreur
    try {
      const payload = JSON.parse(message.toString())
      sendResponse(
        payload.deployment_id,
        'failed',
        `Erreur: ${error.message}`,
        { error: error.stack }
      )
      console.log('📤 Notification d\'erreur envoyée au serveur')
    } catch (parseError) {
      console.error('❌ Impossible d\'envoyer la notification d\'erreur')
    }

    console.log('─'.repeat(60) + '\n')
  }
}

/**
 * Envoyer une réponse de configuration au serveur
 */
function sendResponse(deploymentId, status, message, metadata = {}) {
  const response = {
    deployment_id: deploymentId,
    device_serial: SERIAL_NUMBER,
    status,
    message,
    timestamp: new Date().toISOString(),
    metadata,
  }

  client.publish(RESPONSE_TOPIC, JSON.stringify(response), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Erreur lors de l\'envoi de la réponse:', err)
    } else {
      const statusEmoji = {
        acknowledged: '📨',
        applied: '✅',
        failed: '❌'
      }[status] || '📤'
      console.log(`${statusEmoji} Réponse envoyée: ${status.toUpperCase()}`)
    }
  })
}

/**
 * Envoyer le statut de l'appareil
 */
function sendStatus(status) {
  const payload = {
    device_serial: SERIAL_NUMBER,
    status,
    timestamp: new Date().toISOString(),
  }

  client.publish(STATUS_TOPIC, JSON.stringify(payload), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Erreur lors de l\'envoi du statut:', err)
    } else {
      console.log(`📡 Statut envoyé: ${status}`)
    }
  })
}

/**
 * Télécharger un fichier depuis une URL (supporte les URLs signées)
 */
function downloadFile(url, filepath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http
    const file = fs.createWriteStream(filepath)

    const request = protocol.get(url, (response) => {
      // Gérer les redirections
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location
        console.log(`🔄 Redirection vers: ${redirectUrl.substring(0, 50)}...`)
        file.close()
        fs.unlink(filepath, () => {})
        downloadFile(redirectUrl, filepath).then(resolve).catch(reject)
        return
      }

      if (response.statusCode !== 200) {
        file.close()
        fs.unlink(filepath, () => {})
        reject(new Error(`Échec du téléchargement: HTTP ${response.statusCode}`))
        return
      }

      let downloadedBytes = 0
      const totalBytes = parseInt(response.headers['content-length'] || '0')

      response.on('data', (chunk) => {
        downloadedBytes += chunk.length
        if (totalBytes > 0) {
          const progress = ((downloadedBytes / totalBytes) * 100).toFixed(1)
          process.stdout.write(`\r   Progression: ${progress}% (${(downloadedBytes / 1024).toFixed(1)} KB / ${(totalBytes / 1024).toFixed(1)} KB)`)
        }
      })

      response.pipe(file)

      file.on('finish', () => {
        if (totalBytes > 0) {
          process.stdout.write('\n')
        }
        file.close()
        resolve()
      })
    })

    request.on('error', (err) => {
      file.close()
      fs.unlink(filepath, () => {})
      reject(err)
    })

    file.on('error', (err) => {
      file.close()
      fs.unlink(filepath, () => {})
      reject(err)
    })
  })
}

// Gestion de la fermeture propre
process.on('SIGINT', () => {
  console.log('\n\n👋 Arrêt du simulateur...')
  sendStatus('offline')
  setTimeout(() => {
    client.end()
    console.log('✅ Déconnecté proprement')
    process.exit(0)
  }, 1000)
})

console.log('✨ Simulateur prêt et en écoute!\n')
