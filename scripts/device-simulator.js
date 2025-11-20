#!/usr/bin/env node

/**
 * Simulateur d'Appareil IoT
 *
 * Ce script simule un appareil de prélèvement d'air qui envoie des données via MQTT
 *
 * Usage:
 *   node scripts/device-simulator.js <device_id> [serial_number]
 *
 * Exemple:
 *   node scripts/device-simulator.js abc123 SN-2024-001
 */

const mqtt = require('mqtt')

// Configuration
const BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
const DEVICE_ID = process.argv[2] || 'test-device-001'
const SERIAL_NUMBER = process.argv[3] || 'SN-SIMULATOR-001'
const SEND_INTERVAL = 10000 // Envoyer des données toutes les 10 secondes

console.log('🚀 Device Simulator Starting...')
console.log(`📡 Broker: ${BROKER_URL}`)
console.log(`🔑 Device ID: ${DEVICE_ID}`)
console.log(`🏷️  Serial Number: ${SERIAL_NUMBER}`)
console.log('─'.repeat(50))

// Connexion au broker MQTT
const client = mqtt.connect(BROKER_URL, {
  clientId: `device-${DEVICE_ID}`,
  clean: true,
  reconnectPeriod: 1000
})

client.on('connect', () => {
  console.log('✅ Connected to MQTT broker')

  // S'abonner aux commandes pour cet appareil
  const commandTopic = `devices/${DEVICE_ID}/commands`
  client.subscribe(commandTopic, (err) => {
    if (err) {
      console.error('❌ Error subscribing to commands:', err)
    } else {
      console.log(`📡 Subscribed to ${commandTopic}`)
    }
  })

  // Envoyer le statut initial
  sendStatus('active')

  // Commencer à envoyer des données périodiquement
  startDataGeneration()
})

client.on('error', (error) => {
  console.error('❌ MQTT Error:', error)
})

client.on('message', (topic, message) => {
  console.log(`📩 Received command on ${topic}:`, message.toString())

  try {
    const command = JSON.parse(message.toString())
    handleCommand(command)
  } catch (error) {
    console.error('❌ Error parsing command:', error)
  }
})

// Générer des données aléatoires mais réalistes
function generateData() {
  const baseTemp = 20
  const basePressure = 1013
  const baseHumidity = 50

  // Ajouter des variations aléatoires
  const variation = () => (Math.random() - 0.5) * 2

  return {
    temperature: parseFloat((baseTemp + variation() * 5).toFixed(2)),
    pressure: parseFloat((basePressure + variation() * 10).toFixed(2)),
    humidity: parseFloat((baseHumidity + variation() * 20).toFixed(2)),
    pm25: parseFloat((10 + Math.random() * 20).toFixed(2)),
    pm10: parseFloat((15 + Math.random() * 30).toFixed(2))
  }
}

// Envoyer des données de mesure
function sendData() {
  const data = generateData()
  const battery = Math.max(20, Math.min(100, 85 + (Math.random() - 0.5) * 10))

  const payload = {
    device_id: DEVICE_ID,
    serial_number: SERIAL_NUMBER,
    timestamp: new Date().toISOString(),
    data,
    status: 'active',
    battery: Math.floor(battery),
    signal_strength: -65 + Math.floor(Math.random() * 20)
  }

  const topic = `devices/${DEVICE_ID}/data`
  client.publish(topic, JSON.stringify(payload), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Error publishing data:', err)
    } else {
      console.log(`📤 Sent data: Temp=${data.temperature}°C, PM2.5=${data.pm25}µg/m³, Battery=${payload.battery}%`)
    }
  })
}

// Envoyer le statut de l'appareil
function sendStatus(status) {
  const payload = {
    device_id: DEVICE_ID,
    serial_number: SERIAL_NUMBER,
    status,
    timestamp: new Date().toISOString()
  }

  const topic = `devices/${DEVICE_ID}/status`
  client.publish(topic, JSON.stringify(payload), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Error publishing status:', err)
    } else {
      console.log(`📤 Sent status: ${status}`)
    }
  })
}

// Gérer les commandes reçues
function handleCommand(command) {
  console.log('⚙️  Executing command:', command.command)

  switch (command.command) {
    case 'restart':
      console.log('🔄 Restarting device...')
      sendStatus('maintenance')
      setTimeout(() => {
        sendStatus('active')
        console.log('✅ Device restarted')
      }, 3000)
      break

    case 'calibrate':
      console.log('🔧 Calibrating sensors...')
      sendStatus('maintenance')
      setTimeout(() => {
        sendStatus('active')
        console.log('✅ Calibration complete')
      }, 5000)
      break

    case 'update_config':
      console.log('📝 Updating configuration:', command.config)
      break

    default:
      console.log(`⚠️  Unknown command: ${command.command}`)
  }
}

// Démarrer la génération de données
function startDataGeneration() {
  console.log(`⏰ Sending data every ${SEND_INTERVAL / 1000} seconds`)

  // Envoyer immédiatement
  sendData()

  // Puis envoyer périodiquement
  setInterval(() => {
    sendData()
  }, SEND_INTERVAL)
}

// Gérer l'arrêt propre
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down device simulator...')
  sendStatus('offline')
  setTimeout(() => {
    client.end()
    process.exit(0)
  }, 1000)
})

console.log('✨ Device simulator ready!')
