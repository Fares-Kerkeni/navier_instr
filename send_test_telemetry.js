require('dotenv').config({ path: '.env.local' });
const mqtt = require('mqtt');
const { createClient } = require('@supabase/supabase-js');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Configuration MQTT
const MQTT_BROKER = 'mqtt://localhost:1883';
const DEVICE_SERIAL = 'test'; // Le serial number de notre appareil

async function sendTestTelemetry() {
  console.log('\n🚀 ENVOI DE DONNÉES DE TEST\n');
  console.log('=' .repeat(60));

  // 1. Vérifier que l'appareil existe
  console.log('\n📋 Étape 1: Vérification de l\'appareil');
  const { data: device, error: deviceError } = await supabaseAdmin
    .from('devices')
    .select('id, serial_number, name, status, laboratory_id')
    .eq('serial_number', DEVICE_SERIAL)
    .single();

  if (deviceError || !device) {
    console.error('❌ Appareil "test" non trouvé:', deviceError);
    process.exit(1);
  }

  console.log(`✅ Appareil trouvé: ${device.name} (${device.serial_number})`);
  console.log(`   ID: ${device.id}`);
  console.log(`   Status: ${device.status}`);
  console.log(`   Laboratory: ${device.laboratory_id || 'Non assigné'}`);

  // 2. Mettre l'appareil en mode "active" s'il est offline
  if (device.status !== 'active') {
    console.log('\n📋 Étape 2: Activation de l\'appareil');
    const { error: updateError } = await supabaseAdmin
      .from('devices')
      .update({ status: 'active' })
      .eq('id', device.id);

    if (updateError) {
      console.error('❌ Erreur lors de l\'activation:', updateError);
    } else {
      console.log('✅ Appareil activé avec succès');
    }
  } else {
    console.log('\n✅ Étape 2: Appareil déjà actif');
  }

  // 3. Connexion au broker MQTT
  console.log('\n📋 Étape 3: Connexion au broker MQTT');
  console.log(`   Broker: ${MQTT_BROKER}`);

  const client = mqtt.connect(MQTT_BROKER);

  client.on('connect', async () => {
    console.log('✅ Connecté au broker MQTT');

    // 3.5. Authentifier l'appareil d'abord
    console.log('\n📋 Étape 3.5: Authentification de l'appareil');
    const connectTopic = `v1/devices/${DEVICE_SERIAL}/connect`;
    client.publish(connectTopic, JSON.stringify({
      device_id: DEVICE_SERIAL,
      firmware_version: '1.0.0',
      model: 'Legend\'AIR V1.0'
    }), { qos: 1 });

    console.log('✅ Message de connexion envoyé');
    console.log('⏳ Attente de l\'authentification (2 secondes)...\n');

    // Attendre que l'authentification soit traitée
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 4. Envoyer plusieurs messages de télémétrie
    console.log('📋 Étape 4: Envoi de données de télémétrie');
    console.log('=' .repeat(60));

    const totalMessages = 10;
    let sentCount = 0;

    for (let i = 0; i < totalMessages; i++) {
      const telemetryData = {
        device_id: DEVICE_SERIAL,
        timestamp: new Date().toISOString(),
        temperature: (20 + Math.random() * 10).toFixed(2), // 20-30°C
        humidity: (40 + Math.random() * 40).toFixed(2),    // 40-80%
        pressure: (1000 + Math.random() * 50).toFixed(2),  // 1000-1050 hPa
        battery_level: Math.max(50, 100 - i * 5),          // Décroissant de 100 à 50
        signal_strength: -50 - Math.floor(Math.random() * 30), // -50 à -80 dBm
        ph_level: (6.5 + Math.random() * 2).toFixed(2),    // 6.5-8.5
        dissolved_oxygen: (5 + Math.random() * 5).toFixed(2), // 5-10 mg/L
        turbidity: (1 + Math.random() * 4).toFixed(2),     // 1-5 NTU
        metadata: {
          location: 'Laboratory Test Area',
          sampling_point: 'SP-001',
          operator: 'Automated Test'
        }
      };

      const topic = `v1/devices/${DEVICE_SERIAL}/telemetry`;

      client.publish(topic, JSON.stringify(telemetryData), (err) => {
        if (err) {
          console.error(`❌ Erreur envoi message ${i + 1}:`, err);
        } else {
          sentCount++;
          console.log(`✅ Message ${i + 1}/${totalMessages} envoyé`);
          console.log(`   - Temperature: ${telemetryData.temperature}°C`);
          console.log(`   - Humidity: ${telemetryData.humidity}%`);
          console.log(`   - Battery: ${telemetryData.battery_level}%`);
          console.log(`   - pH: ${telemetryData.ph_level}`);
          console.log('');
        }
      });

      // Attendre 500ms entre chaque message
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // 5. Attendre un peu pour que les messages soient traités
    console.log('\n⏳ Attente du traitement des messages (3 secondes)...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // 6. Vérifier les données insérées
    console.log('\n📋 Étape 5: Vérification des données dans la base');
    console.log('=' .repeat(60));

    const { data: telemetry, error: telemetryError } = await supabaseAdmin
      .from('device_telemetry')
      .select('id, temperature, humidity, battery_level, created_at')
      .eq('device_id', device.id)
      .order('created_at', { ascending: false })
      .limit(15);

    if (telemetryError) {
      console.error('❌ Erreur récupération télémétrie:', telemetryError);
    } else {
      console.log(`✅ ${telemetry?.length || 0} enregistrements de télémétrie trouvés`);

      if (telemetry && telemetry.length > 0) {
        console.log('\n📊 Derniers enregistrements:');
        telemetry.slice(0, 5).forEach((t, idx) => {
          console.log(`   ${idx + 1}. Temp: ${t.temperature}°C, Humidity: ${t.humidity}%, Battery: ${t.battery_level}%`);
        });

        // Calculer la batterie moyenne
        const avgBattery = Math.round(
          telemetry.reduce((sum, t) => sum + (t.battery_level || 0), 0) / telemetry.length
        );
        console.log(`\n   📊 Batterie moyenne: ${avgBattery}%`);
      }
    }

    // 7. Créer quelques alertes de test
    console.log('\n📋 Étape 6: Création d\'alertes de test');
    console.log('=' .repeat(60));

    const alerts = [
      {
        device_id: device.id,
        severity: 'warning',
        title: 'Température élevée',
        message: 'La température dépasse le seuil de sécurité',
        is_acknowledged: false,
        resolved: false,
        metadata: { threshold: 25, current_value: 28.5 }
      },
      {
        device_id: device.id,
        severity: 'info',
        title: 'Batterie faible',
        message: 'Le niveau de batterie est en dessous de 70%',
        is_acknowledged: false,
        resolved: false,
        metadata: { threshold: 70, current_value: 65 }
      }
    ];

    for (const alert of alerts) {
      const { error: alertError } = await supabaseAdmin
        .from('alerts')
        .insert(alert);

      if (alertError) {
        console.error(`❌ Erreur création alerte "${alert.title}":`, alertError);
      } else {
        console.log(`✅ Alerte créée: "${alert.title}" (${alert.severity})`);
      }
    }

    // 8. Résumé final
    console.log('\n' + '=' .repeat(60));
    console.log('✅ TEST TERMINÉ AVEC SUCCÈS');
    console.log('=' .repeat(60));
    console.log('\n📊 RÉSUMÉ:');
    console.log(`   - Appareil: ${device.serial_number} (${device.status})`);
    console.log(`   - Messages MQTT envoyés: ${sentCount}/${totalMessages}`);
    console.log(`   - Données de télémétrie: ${telemetry?.length || 0} enregistrements`);
    console.log(`   - Alertes créées: ${alerts.length}`);
    console.log('\n💡 Maintenant, rafraîchis le dashboard pour voir les données!');
    console.log('   Dashboard: http://localhost:3000/dashboard\n');

    client.end();
    process.exit(0);
  });

  client.on('error', (err) => {
    console.error('❌ Erreur MQTT:', err);
    process.exit(1);
  });
}

// Exécuter le test
sendTestTelemetry().catch(err => {
  console.error('❌ Erreur:', err);
  process.exit(1);
});
