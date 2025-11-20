require('dotenv').config({ path: '.env.local' });
const mqtt = require('mqtt');

const BROKER_URL = 'mqtt://localhost:1883';
const DEVICE_SERIAL = 'test';

console.log('\n🚀 TEST ENVOI MQTT → BROKER → DATABASE\n');
console.log('=' .repeat(60));

const client = mqtt.connect(BROKER_URL);

client.on('connect', async () => {
  console.log('✅ Connecté au broker MQTT\n');

  // Étape 1: Authentifier l'appareil
  console.log('📋 Étape 1: Authentification de l\'appareil');
  client.publish(`v1/devices/${DEVICE_SERIAL}/connect`, JSON.stringify({
    device_id: DEVICE_SERIAL,
    firmware_version: '1.0.0',
    model: 'LegendAIR V1.0'
  }), { qos: 1 });

  console.log('✅ Message de connexion envoyé');
  console.log('⏳ Attente de l\'authentification (2s)...\n');

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Étape 2: Envoyer de la télémétrie
  console.log('📋 Étape 2: Envoi de télémétrie (10 messages)\n');

  for (let i = 0; i < 10; i++) {
    const telemetryData = {
      ts: Date.now(),
      temperature: parseFloat((20 + Math.random() * 10).toFixed(2)),
      humidity: parseFloat((40 + Math.random() * 40).toFixed(2)),
      pressure: parseFloat((1000 + Math.random() * 50).toFixed(2)),
      flow_rate: parseFloat((5 + Math.random() * 5).toFixed(2)),
      back_pressure: parseFloat((-50 - Math.random() * 30).toFixed(2)),
      battery_level: Math.max(50, 100 - i * 5),
      metadata: {
        test: true,
        message_number: i + 1
      }
    };

    client.publish(`v1/devices/${DEVICE_SERIAL}/telemetry`, JSON.stringify(telemetryData), { qos: 1 });

    console.log(`✅ Message ${i + 1}/10 envoyé`);
    console.log(`   - Température: ${telemetryData.temperature}°C`);
    console.log(`   - Batterie: ${telemetryData.battery_level}%`);
    console.log(`   - Timestamp: ${telemetryData.ts}\n`);

    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('⏳ Attente du traitement (3s)...\n');
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Étape 3: Vérifier les données
  console.log('📋 Étape 3: Vérification des données');
  const { createClient } = require('@supabase/supabase-js');
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data: device } = await supabase
    .from('devices')
    .select('id')
    .eq('serial_number', DEVICE_SERIAL)
    .single();

  if (device) {
    const { data: telemetry } = await supabase
      .from('device_telemetry')
      .select('id, temperature, battery_level, ts')
      .eq('device_id', device.id)
      .order('ts', { ascending: false })
      .limit(10);

    console.log('\n' + '=' .repeat(60));
    console.log('✅ RÉSULTAT');
    console.log('=' .repeat(60));
    console.log(`\n📊 ${telemetry?.length || 0} enregistrements trouvés dans la BD`);

    if (telemetry && telemetry.length > 0) {
      console.log('\n📋 Derniers enregistrements:');
      telemetry.slice(0, 5).forEach((t, idx) => {
        console.log(`   ${idx + 1}. Temp: ${t.temperature}°C, Batterie: ${t.battery_level}%`);
      });

      const avgBattery = Math.round(
        telemetry.reduce((sum, t) => sum + (t.battery_level || 0), 0) / telemetry.length
      );
      console.log(`\n   📊 Batterie moyenne: ${avgBattery}%`);
    }
  }

  console.log('\n💡 Rafraîchis le dashboard: http://localhost:3000/dashboard\n');

  client.end();
  process.exit(0);
});

client.on('error', (err) => {
  console.error('❌ Erreur MQTT:', err);
  process.exit(1);
});
