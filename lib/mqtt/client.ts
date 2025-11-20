import mqtt, { MqttClient } from 'mqtt'

export interface MQTTMessage {
  topic: string
  payload: any
  timestamp: number
}

export class CloudCodeMQTTClient {
  private client: MqttClient | null = null
  private subscribers: Map<string, Set<(message: MQTTMessage) => void>> = new Map()

  constructor(
    private brokerUrl: string,
    private options?: {
      username?: string
      password?: string
      clientId?: string
    }
  ) {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.client = mqtt.connect(this.brokerUrl, {
          clientId: this.options?.clientId || `cloud-code-${Math.random().toString(16).slice(3)}`,
          username: this.options?.username,
          password: this.options?.password,
          clean: true,
          reconnectPeriod: 5000,
        })

        this.client.on('connect', () => {
          console.log('MQTT Connected')
          resolve()
        })

        this.client.on('error', (error) => {
          console.error('MQTT Error:', error)
          reject(error)
        })

        this.client.on('message', (topic, payload) => {
          const message: MQTTMessage = {
            topic,
            payload: this.parsePayload(payload),
            timestamp: Date.now(),
          }

          this.notifySubscribers(topic, message)
        })

        this.client.on('close', () => {
          console.log('MQTT Connection closed')
        })
      } catch (error) {
        reject(error)
      }
    })
  }

  private parsePayload(payload: Buffer): any {
    try {
      return JSON.parse(payload.toString())
    } catch {
      return payload.toString()
    }
  }

  subscribe(topic: string, callback: (message: MQTTMessage) => void): void {
    if (!this.client) {
      throw new Error('MQTT client not connected')
    }

    if (!this.subscribers.has(topic)) {
      this.subscribers.set(topic, new Set())
      this.client.subscribe(topic, (error) => {
        if (error) {
          console.error(`Failed to subscribe to ${topic}:`, error)
        }
      })
    }

    this.subscribers.get(topic)!.add(callback)
  }

  unsubscribe(topic: string, callback: (message: MQTTMessage) => void): void {
    const subscribers = this.subscribers.get(topic)
    if (subscribers) {
      subscribers.delete(callback)
      if (subscribers.size === 0) {
        this.subscribers.delete(topic)
        this.client?.unsubscribe(topic)
      }
    }
  }

  publish(topic: string, message: any, options?: { qos?: 0 | 1 | 2; retain?: boolean }): void {
    if (!this.client) {
      throw new Error('MQTT client not connected')
    }

    const payload = typeof message === 'string' ? message : JSON.stringify(message)

    this.client.publish(topic, payload, {
      qos: options?.qos || 0,
      retain: options?.retain || false,
    })
  }

  private notifySubscribers(topic: string, message: MQTTMessage): void {
    // Exact match
    const exactSubscribers = this.subscribers.get(topic)
    if (exactSubscribers) {
      exactSubscribers.forEach(callback => callback(message))
    }

    // Wildcard matches
    this.subscribers.forEach((subscribers, pattern) => {
      if (this.matchTopic(pattern, topic)) {
        subscribers.forEach(callback => callback(message))
      }
    })
  }

  private matchTopic(pattern: string, topic: string): boolean {
    const patternParts = pattern.split('/')
    const topicParts = topic.split('/')

    if (pattern === topic) return true

    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i] === '#') {
        return true
      }

      if (patternParts[i] !== '+' && patternParts[i] !== topicParts[i]) {
        return false
      }
    }

    return patternParts.length === topicParts.length
  }

  disconnect(): void {
    if (this.client) {
      this.client.end()
      this.client = null
      this.subscribers.clear()
    }
  }

  isConnected(): boolean {
    return this.client?.connected || false
  }
}

// Topic structure convention:
// devices/{device_id}/data - Device data/measurements
// devices/{device_id}/status - Device status updates
// devices/{device_id}/commands - Commands to device
// devices/{device_id}/events - Device events
// devices/{device_id}/alerts - Device alerts
