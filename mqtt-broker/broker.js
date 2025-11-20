#!/usr/bin/env node
/**
 * Broker MQTT Legend'AIR - Node.js
 * Auto-provisioning et authentification des appareils
 */

// Charger les variables d'environnement
require('dotenv').config({ path: require('path').join(__dirname, '../.env.local') });

const aedes = require('aedes')();
const net = require('net');
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

// Fonction pour générer un UUID v4
const uuidv4 = () => crypto.randomUUID();

// Configuration
const MQTT_PORT = 1883;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Erreur: Variables d\'environnement Supabase manquantes');
  console.error('   Vérifiez .env.local et mqtt-broker/.env');
  process.exit(1);
}

// Client Supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// IDs par défaut
let defaultManufacturerId = null;
let defaultDeviceProfileId = null;

// Serveur TCP
const server = net.createServer(aedes.handle);

console.log(`
============================================================
🦟 BROKER MQTT LEGEND'AIR (Node.js)
============================================================
🌐 Host: 0.0.0.0
🔌 Port: ${MQTT_PORT}
📊 Supabase: ${SUPABASE_URL}
============================================================
`);

/**
 * Initialisation des IDs par défaut
 */
async function initializeDefaults() {
  try {
    // Récupérer le fabricant par défaut
    const { data: manufacturers } = await supabase
      .from('manufacturers')
      .select('id')
      .limit(1);

    if (manufacturers && manufacturers.length > 0) {
      defaultManufacturerId = manufacturers[0].id;
    }

    // Récupérer le profil par défaut
    const { data: profiles } = await supabase
      .from('device_profiles')
      .select('id')
      .limit(1);

    if (profiles && profiles.length > 0) {
      defaultDeviceProfileId = profiles[0].id;
    }

    console.log('✅ Broker MQTT Legend\'AIR initialisé');
    console.log(`📊 Supabase: Connecté`);
    if (defaultManufacturerId) {
      console.log(`🏭 Manufacturer: ${defaultManufacturerId}`);
    }
    console.log('');
  } catch (error) {
    console.error('❌ Erreur initialisation:', error.message);
  }
}

/**
 * Vérifie si un appareil existe
 */
async function checkDeviceExists(serialNumber) {
  try {
    const { data, error } = await supabase
      .from('devices')
      .select('id, name, status')
      .eq('serial_number', serialNumber)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('❌ Erreur vérification appareil:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('❌ Erreur checkDeviceExists:', error.message);
    return null;
  }
}

/**
 * Crée un nouvel appareil (auto-provisioning)
 */
async function createDevice(serialNumber, deviceData = {}) {
  try {
    const deviceId = uuidv4();
    const model = deviceData.model || 'Legend\'AIR V1.0';

    const newDevice = {
      id: deviceId,
      serial_number: serialNumber,
      name: serialNumber,
      manufacturer_id: defaultManufacturerId,
      laboratory_id: null, // Non assigné
      model: model,
      type: 'Legend\'AIR_V1.0',
      device_profile_id: defaultDeviceProfileId,
      status: 'offline',
      additional_info: {
        auto_provisioned: true,
        provisioned_at: new Date().toISOString(),
        firmware_version: deviceData.firmware_version || 'unknown'
      }
    };

    const { data, error } = await supabase
      .from('devices')
      .insert(newDevice)
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur création appareil:', error);
      return null;
    }

    // Créer un événement de lifecycle
    await supabase.from('device_lifecycle_events').insert({
      id: uuidv4(),
      device_id: deviceId,
      event_type: 'PROVISIONED',
      timestamp: new Date().toISOString(),
      details: {
        auto_provisioned: true,
        model: model
      }
    });

    console.log(`✅ Appareil ${serialNumber} créé avec ID: ${deviceId}`);
    return data;
  } catch (error) {
    console.error('❌ Erreur createDevice:', error.message);
    return null;
  }
}

/**
 * Met à jour le statut d'un appareil
 */
async function updateDeviceStatus(deviceId, status) {
  try {
    await supabase
      .from('devices')
      .update({
        status,
        last_seen: new Date().toISOString()
      })
      .eq('id', deviceId);

    // Créer un événement de lifecycle
    await supabase.from('device_lifecycle_events').insert({
      id: uuidv4(),
      device_id: deviceId,
      event_type: status === 'online' ? 'CONNECTED' : 'DISCONNECTED',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Erreur updateDeviceStatus:', error.message);
  }
}

/**
 * Enregistre les données de télémétrie
 */
async function saveTelemetry(deviceId, telemetryData) {
  try {
    const now = Date.now(); // Unix timestamp en millisecondes

    const telemetryRecord = {
      id: uuidv4(),
      device_id: deviceId,
      ts: telemetryData.ts || now, // Timestamp Unix (obligatoire)
      received_at: new Date().toISOString(),
      temperature: telemetryData.temperature || telemetryData.temp || null,
      pressure: telemetryData.pressure || telemetryData.pres || null,
      humidity: telemetryData.humidity || telemetryData.hum || null,
      flow_rate: telemetryData.flow_rate || telemetryData.f_init || telemetryData.f_fin || null,
      back_pressure: telemetryData.back_pressure || telemetryData.bp || null,
      battery_level: telemetryData.battery_level || telemetryData.bat_lev || null,
      latitude: telemetryData.latitude || telemetryData.pos?.lat || null,
      longitude: telemetryData.longitude || telemetryData.pos?.lon || null,
      metadata: telemetryData.metadata || {},
      created_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('device_telemetry')
      .insert(telemetryRecord);

    if (error) {
      console.error('❌ Erreur insertion télémétrie:', error);
    }
  } catch (error) {
    console.error('❌ Erreur saveTelemetry:', error.message);
  }
}

/**
 * Traite les réponses de configuration des appareils
 */
async function handleConfigResponse(deploymentId, response) {
  try {
    const updateData = {
      status: response.status,
      device_response: response,
    };

    if (response.status === 'acknowledged') {
      updateData.acknowledged_at = new Date().toISOString();
    } else if (response.status === 'applied') {
      updateData.applied_at = new Date().toISOString();
      updateData.acknowledged_at = updateData.acknowledged_at || new Date().toISOString();
    } else if (response.status === 'failed') {
      updateData.failed_at = new Date().toISOString();
      updateData.error_message = response.error || 'Unknown error';
    }

    // Mettre à jour le déploiement
    const { error: deployError } = await supabase
      .from('device_config_deployments')
      .update(updateData)
      .eq('id', deploymentId);

    if (deployError) {
      console.error('❌ Erreur mise à jour déploiement:', deployError);
      return;
    }

    // Si appliqué, mettre à jour l'appareil avec la nouvelle config
    if (response.status === 'applied') {
      const { data: deployment } = await supabase
        .from('device_config_deployments')
        .select('device_id, config_version_id')
        .eq('id', deploymentId)
        .single();

      if (deployment) {
        const { error: deviceError } = await supabase
          .from('devices')
          .update({
            current_config_version_id: deployment.config_version_id,
          })
          .eq('id', deployment.device_id);

        if (deviceError) {
          console.error('❌ Erreur mise à jour appareil:', deviceError);
        }
      }
    }
  } catch (error) {
    console.error('❌ Erreur handleConfigResponse:', error.message);
  }
}

// Cache des appareils connectés
const connectedDevices = new Map(); // clientId -> { serialNumber, deviceId }

/**
 * Événement: Nouveau client connecté
 */
aedes.on('client', async (client) => {
  console.log(`\n📱 Client connecté: ${client.id}`);
});

/**
 * Événement: Client déconnecté
 */
aedes.on('clientDisconnect', async (client) => {
  console.log(`🔌 Client déconnecté: ${client.id}`);

  const deviceInfo = connectedDevices.get(client.id);
  if (deviceInfo) {
    await updateDeviceStatus(deviceInfo.deviceId, 'offline');
    console.log(`🔴 Appareil ${deviceInfo.serialNumber} déconnecté`);
    connectedDevices.delete(client.id);
  }
});

/**
 * Événement: Message publié
 */
aedes.on('publish', async (packet, client) => {
  if (!client) return; // Messages système

  const topic = packet.topic;

  // Ignorer les messages système
  if (topic.startsWith('$SYS/')) return;

  try {
    const payload = JSON.parse(packet.payload.toString());

    console.log(`\n📨 Message MQTT reçu`);
    console.log(`   Topic: ${topic}`);
    console.log(`   Client: ${client.id}`);

    // Format: v1/devices/{serial}/connect
    const topicMatch = topic.match(/^v1\/devices\/([^\/]+)\/(.+)$/);
    if (!topicMatch) return;

    const [, serialNumber, action] = topicMatch;
    console.log(`   Appareil: ${serialNumber}`);
    console.log(`   Action: ${action}`);

    // Gérer la connexion
    if (action === 'connect') {
      let device = await checkDeviceExists(serialNumber);

      if (!device) {
        console.log(`⚠️  Appareil ${serialNumber} inconnu - Provisionnement automatique...`);
        device = await createDevice(serialNumber, payload);

        if (!device) {
          console.error(`❌ Échec du provisionnement de ${serialNumber}`);
          return;
        }
      }

      // Stocker l'association client -> appareil
      connectedDevices.set(client.id, {
        serialNumber,
        deviceId: device.id
      });

      // Mettre à jour le statut
      await updateDeviceStatus(device.id, 'online');
      console.log(`🟢 Appareil ${serialNumber} connecté`);

      // Envoyer un ACK
      const ackTopic = `v1/devices/${serialNumber}/connect/ack`;
      aedes.publish({
        topic: ackTopic,
        payload: JSON.stringify({
          status: 'authenticated',
          device_id: device.id,
          timestamp: new Date().toISOString()
        }),
        qos: 1,
        retain: false
      });
      console.log(`✅ ACK envoyé à ${serialNumber}`);
    }

    // Gérer la télémétrie
    else if (action === 'telemetry') {
      const deviceInfo = connectedDevices.get(client.id);

      if (!deviceInfo) {
        console.warn(`⚠️  Télémétrie reçue d'un appareil non authentifié: ${serialNumber}`);
        return;
      }

      console.log(`📊 Télémétrie reçue de ${serialNumber}`);
      console.log(`   Temperature: ${payload.temperature}°C`);
      console.log(`   Humidity: ${payload.humidity}%`);
      console.log(`   AQI: ${payload.air_quality_index}`);

      await saveTelemetry(deviceInfo.deviceId, payload);
      console.log(`✅ Télémétrie enregistrée`);
    }

    // Gérer la déconnexion
    else if (action === 'disconnect') {
      const deviceInfo = connectedDevices.get(client.id);
      if (deviceInfo) {
        await updateDeviceStatus(deviceInfo.deviceId, 'offline');
        console.log(`🔴 Appareil ${serialNumber} déconnecté`);
        connectedDevices.delete(client.id);
      }
    }

    // Gérer les réponses de configuration
    else if (action === 'config/response') {
      console.log(`📥 Réponse de configuration reçue de ${serialNumber}`);
      console.log(`   Status: ${payload.status}`);
      console.log(`   Deployment ID: ${payload.deployment_id}`);

      if (payload.deployment_id) {
        await handleConfigResponse(payload.deployment_id, {
          status: payload.status,
          error: payload.error,
          details: payload.details
        });
        console.log(`✅ Déploiement ${payload.deployment_id} mis à jour en base de données`);
      }
    }

  } catch (error) {
    console.error('❌ Erreur traitement message:', error.message);
  }
});

/**
 * Démarrage du serveur
 */
server.listen(MQTT_PORT, async () => {
  await initializeDefaults();
  console.log(`
============================================================
🚀 BROKER MQTT DÉMARRÉ
============================================================
📡 En écoute sur les topics MQTT...
🔧 Topics supportés:
   - v1/devices/{serial}/connect
   - v1/devices/{serial}/telemetry
   - v1/devices/{serial}/disconnect
============================================================
`);
});

/**
 * Gestion de l'arrêt propre
 */
process.on('SIGINT', () => {
  console.log('\n🛑 Arrêt du broker MQTT...');
  server.close(() => {
    console.log('✅ Broker arrêté');
    process.exit(0);
  });
});

// Gestion des erreurs
aedes.on('error', (err) => {
  console.error('❌ Erreur Aedes:', err);
});

server.on('error', (err) => {
  console.error('❌ Erreur serveur:', err);
  process.exit(1);
});
