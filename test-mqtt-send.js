const mqtt = require('mqtt')

const DEVICE_SERIAL = 'TEST'
const BROKER_URL = 'mqtt://localhost:1883'

console.log('🔌 Connexion au broker MQTT...')

const client = mqtt.connect(BROKER_URL, {
  clientId: `test-sender-${Date.now()}`,
  clean: true
})

client.on('connect', () => {
  console.log('✅ Connecté au broker MQTT')

  const topic = `v1/devices/${DEVICE_SERIAL}/config`
  const payload = {
    deployment_id: 'test-deployment-123',
    config_version_id: 'test-version-456',
    version: '1.0.0',
    file_url: 'https://example.com/config.bin',
    file_hash: 'abc123',
    file_size: 1024,
    metadata: { test: true }
  }

  console.log(`📤 Envoi du message sur le topic: ${topic}`)
  console.log('📦 Payload:', JSON.stringify(payload, null, 2))

  client.publish(topic, JSON.stringify(payload), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Erreur lors de l\'envoi:', err)
    } else {
      console.log('✅ Message envoyé avec succès!')
    }

    setTimeout(() => {
      console.log('👋 Déconnexion...')
      client.end()
      process.exit(0)
    }, 1000)
  })
})

client.on('error', (err) => {
  console.error('❌ Erreur de connexion:', err)
  process.exit(1)
})
