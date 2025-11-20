require('dotenv').config({ path: '.env.local' });
const mqtt = require('mqtt');

const BROKER_URL = 'mqtt://localhost:1883';
const DEVICE_SERIAL = 'test';

// Coordonnées GPS de Paris (exemple)
const PARIS_LAT = 48.8566;
const PARIS_LON = 2.3522;

console.log('\n🚀 ENVOI DE TÉLÉMÉTRIE AVEC GPS\n');
console.log('='.repeat(60));

const client = mqtt.connect(BROKER_URL);

client.on('connect', async () => {
  console.log('✅ Connecté au broker MQTT\n');

  // Authentification
  console.log('📋 Étape 1: Authentification');
  client.publish(`v1/devices/${DEVICE_SERIAL}/connect`, JSON.stringify({
    device_id: DEVICE_SERIAL,
    firmware_version: '1.0.0',
    model: 'LegendAIR V1.0'
  }), { qos: 1 });

  console.log('✅ Message de connexion envoyé');
  console.log('⏳ Attente (2s)...\n');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Envoyer 20 messages avec GPS et variation de position
  console.log('📋 Étape 2: Envoi de 20 messages avec GPS\n');

  for (let i = 0; i < 20; i++) {
    // GPS FIXE - Position ne change pas (Tour Eiffel, Paris)
    const FIXED_LAT = 48.8584;
    const FIXED_LON = 2.2945;

    const telemetryData = {
      ts: Date.now(),
      temperature: parseFloat((20 + Math.random() * 10).toFixed(2)),
      humidity: parseFloat((40 + Math.random() * 40).toFixed(2)),
      pressure: parseFloat((1000 + Math.random() * 50).toFixed(2)),
      flow_rate: parseFloat((5 + Math.random() * 5).toFixed(2)),
      back_pressure: parseFloat((-50 - Math.random() * 30).toFixed(2)),
      battery_level: Math.max(50, 100 - i * 2.5),
      latitude: FIXED_LAT,  // Position GPS FIXE
      longitude: FIXED_LON, // Position GPS FIXE
      metadata: {
        test: true,
        with_gps: true,
        message_number: i + 1
      }
    };

    client.publish(`v1/devices/${DEVICE_SERIAL}/telemetry`, JSON.stringify(telemetryData), { qos: 1 });

    console.log(`✅ Message ${i + 1}/20 envoyé`);
    console.log(`   - Température: ${telemetryData.temperature}°C`);
    console.log(`   - Batterie: ${telemetryData.battery_level}%`);
    console.log(`   - Position: ${telemetryData.latitude}, ${telemetryData.longitude}`);
    console.log('');

    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('⏳ Attente du traitement (3s)...\n');
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Vérifier les données
  console.log('📋 Étape 3: Vérification\n');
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
      .select('id, temperature, battery_level, latitude, longitude, ts')
      .eq('device_id', device.id)
      .not('latitude', 'is', null)
      .not('longitude', 'is', null)
      .order('ts', { ascending: false })
      .limit(5);

    console.log('='.repeat(60));
    console.log('✅ RÉSULTAT');
    console.log('='.repeat(60));
    console.log(`\n📊 ${telemetry?.length || 0} enregistrements avec GPS trouvés\n`);

    if (telemetry && telemetry.length > 0) {
      console.log('📋 Derniers enregistrements avec position:');
      telemetry.forEach((t, idx) => {
        console.log(`   ${idx + 1}. Temp: ${t.temperature}°C, Batterie: ${t.battery_level}%`);
        console.log(`      GPS: ${t.latitude}, ${t.longitude}`);
      });
    }
  }

  console.log('\n💡 Rafraîchis maintenant:');
  console.log('   - Dashboard: http://localhost:3000/dashboard');
  console.log('   - Carte: http://localhost:3000/dashboard/map');
  console.log('');

  client.end();
  process.exit(0);
});

client.on('error', (err) => {
  console.error('❌ Erreur MQTT:', err);
  process.exit(1);
});
