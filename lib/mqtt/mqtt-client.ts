import mqtt from 'mqtt'

let client: mqtt.MqttClient | null = null

export interface DeviceData {
  device_id: string
  serial_number: string
  timestamp: string
  data: {
    temperature: number
    pressure: number
    humidity: number
    pm25: number
    pm10: number
  }
  status: 'active' | 'offline' | 'maintenance' | 'error'
  battery: number
  signal_strength: number
}

export function getMqttClient() {
  if (!client) {
    // Configuration du broker MQTT
    // Pour le développement, on peut utiliser un broker public ou local
    const brokerUrl = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'

    client = mqtt.connect(brokerUrl, {
      clientId: `cloud-code-server-${Math.random().toString(16).slice(2, 8)}`,
      username: process.env.MQTT_USERNAME,
      password: process.env.MQTT_PASSWORD,
      reconnectPeriod: 1000,
      connectTimeout: 30000
    })

    client.on('connect', () => {
      console.log('✅ Connected to MQTT broker')

      // S'abonner aux topics des appareils
      client?.subscribe('devices/+/data', (err) => {
        if (err) {
          console.error('❌ Error subscribing to devices/+/data:', err)
        } else {
          console.log('📡 Subscribed to devices/+/data')
        }
      })

      client?.subscribe('devices/+/status', (err) => {
        if (err) {
          console.error('❌ Error subscribing to devices/+/status:', err)
        } else {
          console.log('📡 Subscribed to devices/+/status')
        }
      })
    })

    client.on('error', (error) => {
      console.error('❌ MQTT connection error:', error)
    })

    client.on('offline', () => {
      console.log('⚠️ MQTT client offline')
    })

    client.on('reconnect', () => {
      console.log('🔄 Reconnecting to MQTT broker...')
    })
  }

  return client
}

export function subscribeTopic(topic: string, callback: (data: any) => void) {
  const client = getMqttClient()

  client.subscribe(topic, (err) => {
    if (err) {
      console.error(`❌ Error subscribing to ${topic}:`, err)
    } else {
      console.log(`📡 Subscribed to ${topic}`)
    }
  })

  client.on('message', (receivedTopic, message) => {
    if (receivedTopic === topic || matchTopic(topic, receivedTopic)) {
      try {
        const data = JSON.parse(message.toString())
        callback(data)
      } catch (error) {
        console.error('❌ Error parsing MQTT message:', error)
      }
    }
  })
}

export function publishToDevice(deviceId: string, command: string, payload: any) {
  const client = getMqttClient()
  const topic = `devices/${deviceId}/commands`

  client.publish(topic, JSON.stringify({ command, ...payload }), { qos: 1 }, (err) => {
    if (err) {
      console.error(`❌ Error publishing to ${topic}:`, err)
    } else {
      console.log(`📤 Published command to ${topic}`)
    }
  })
}

// Helper pour matcher les topics avec wildcards (+, #)
function matchTopic(pattern: string, topic: string): boolean {
  const patternParts = pattern.split('/')
  const topicParts = topic.split('/')

  if (pattern.includes('#')) {
    // # match tout après
    const hashIndex = patternParts.indexOf('#')
    return patternParts.slice(0, hashIndex).every((part, i) =>
      part === '+' || part === topicParts[i]
    )
  }

  if (patternParts.length !== topicParts.length) {
    return false
  }

  return patternParts.every((part, i) =>
    part === '+' || part === topicParts[i]
  )
}

export function closeMqttClient() {
  if (client) {
    client.end()
    client = null
    console.log('🔌 MQTT client disconnected')
  }
}
