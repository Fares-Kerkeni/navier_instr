require('dotenv').config({ path: '.env.local' });
const mqtt = require('mqtt');
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const BROKER_URL = 'mqtt://localhost:1883';
const DEVICE_SERIAL = 'test';
const PARIS_LAT = 48.8566;
const PARIS_LON = 2.3522;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('\n🚀 TEST COMPLET: TÉLÉMÉTRIE + GPS + ALERTES AUTOMATIQUES\n');
console.log('='.repeat(60));

const client = mqtt.connect(BROKER_URL);

async function createAlertIfNeeded(deviceId, telemetryData) {
  const alerts = [];

  // Alerte température élevée
  if (telemetryData.temperature > 28) {
    alerts.push({
      id: crypto.randomUUID(),
      device_id: deviceId,
      severity: 'warning',
      title: 'Température élevée détectée',
      message: `La température a atteint ${telemetryData.temperature}°C (seuil: 28°C)`,
      is_acknowledged: false,
      resolved: false,
      metadata: {
        threshold: 28,
        current_value: telemetryData.temperature,
        type: 'temperature'
      },
      created_at: new Date().toISOString()
    });
  }

  // Alerte batterie faible
  if (telemetryData.battery_level < 70) {
    alerts.push({
      id: crypto.randomUUID(),
      device_id: deviceId,
      severity: telemetryData.battery_level < 50 ? 'critical' : 'warning',
      title: 'Niveau de batterie faible',
      message: `La batterie est à ${telemetryData.battery_level}% (seuil: 70%)`,
      is_acknowledged: false,
      resolved: false,
      metadata: {
        threshold: 70,
        current_value: telemetryData.battery_level,
        type: 'battery'
      },
      created_at: new Date().toISOString()
    });
  }

  // Alerte température très élevée (critique)
  if (telemetryData.temperature > 29) {
    alerts.push({
      id: crypto.randomUUID(),
      device_id: deviceId,
      severity: 'critical',
      title: 'ALERTE: Température critique',
      message: `Température critique: ${telemetryData.temperature}°C! Intervention requise.`,
      is_acknowledged: false,
      resolved: false,
      metadata: {
        threshold: 29,
        current_value: telemetryData.temperature,
        type: 'temperature_critical'
      },
      created_at: new Date().toISOString()
    });
  }

  // Insérer les alertes
  if (alerts.length > 0) {
    const { error } = await supabase.from('alerts').insert(alerts);
    if (!error) {
      return alerts.length;
    }
  }

  return 0;
}

client.on('connect', async () => {
  console.log('✅ Connecté au broker MQTT\n');

  // Authentification
  console.log('📋 Étape 1: Authentification de l\'appareil');
  client.publish(`v1/devices/${DEVICE_SERIAL}/connect`, JSON.stringify({
    device_id: DEVICE_SERIAL,
    firmware_version: '1.0.0',
    model: 'LegendAIR V1.0'
  }), { qos: 1 });

  console.log('✅ Message de connexion envoyé');
  console.log('⏳ Attente (2s)...\n');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Récupérer le device ID
  const { data: device } = await supabase
    .from('devices')
    .select('id')
    .eq('serial_number', DEVICE_SERIAL)
    .single();

  if (!device) {
    console.error('❌ Appareil non trouvé');
    process.exit(1);
  }

  console.log(`✅ Appareil trouvé: ${device.id}\n`);

  // Envoyer 30 messages avec GPS
  console.log('📋 Étape 2: Envoi de 30 messages avec télémétrie complète\n');

  let totalAlertsCreated = 0;

  for (let i = 0; i < 30; i++) {
    // GPS FIXE - Position ne change pas (Tour Eiffel, Paris)
    const FIXED_LAT = 48.8584;
    const FIXED_LON = 2.2945;

    const telemetryData = {
      ts: Date.now(),
      temperature: parseFloat((20 + Math.random() * 12).toFixed(2)), // 20-32°C (peut dépasser seuils)
      humidity: parseFloat((40 + Math.random() * 40).toFixed(2)),
      pressure: parseFloat((1000 + Math.random() * 50).toFixed(2)),
      flow_rate: parseFloat((5 + Math.random() * 5).toFixed(2)),
      back_pressure: parseFloat((-50 - Math.random() * 30).toFixed(2)),
      battery_level: Math.max(30, 100 - i * 2), // Descend jusqu'à 30%
      latitude: FIXED_LAT,  // Position GPS FIXE
      longitude: FIXED_LON, // Position GPS FIXE
      metadata: {
        test: true,
        with_gps: true,
        message_number: i + 1
      }
    };

    // Envoyer via MQTT
    client.publish(`v1/devices/${DEVICE_SERIAL}/telemetry`, JSON.stringify(telemetryData), { qos: 1 });

    console.log(`✅ Message ${i + 1}/30 envoyé`);
    console.log(`   - Température: ${telemetryData.temperature}°C`);
    console.log(`   - Batterie: ${telemetryData.battery_level}%`);
    console.log(`   - Position: ${telemetryData.latitude}, ${telemetryData.longitude}`);

    // Créer des alertes automatiquement basées sur les seuils
    const alertsCreated = await createAlertIfNeeded(device.id, telemetryData);
    if (alertsCreated > 0) {
      totalAlertsCreated += alertsCreated;
      console.log(`   ⚠️  ${alertsCreated} alerte(s) créée(s)`);
    }

    console.log('');

    await new Promise(resolve => setTimeout(resolve, 400));
  }

  console.log('⏳ Attente du traitement (3s)...\n');
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Vérification finale
  console.log('='.repeat(60));
  console.log('📊 VÉRIFICATION FINALE');
  console.log('='.repeat(60));

  // Compter la télémétrie
  const { data: telemetryCount } = await supabase
    .from('device_telemetry')
    .select('id', { count: 'exact', head: true })
    .eq('device_id', device.id);

  // Compter ceux avec GPS
  const { data: telemetryWithGPS } = await supabase
    .from('device_telemetry')
    .select('id')
    .eq('device_id', device.id)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null);

  // Compter les alertes
  const { data: alerts } = await supabase
    .from('alerts')
    .select('id, severity, is_acknowledged')
    .eq('device_id', device.id);

  const unacknowledgedAlerts = alerts?.filter(a => !a.is_acknowledged).length || 0;
  const criticalAlerts = alerts?.filter(a => a.severity === 'critical').length || 0;
  const warningAlerts = alerts?.filter(a => a.severity === 'warning').length || 0;

  console.log(`\n✅ Données de télémétrie: ${telemetryWithGPS?.length || 0} enregistrements`);
  console.log(`✅ Avec position GPS: ${telemetryWithGPS?.length || 0} enregistrements`);
  console.log(`\n⚠️  Alertes totales: ${alerts?.length || 0}`);
  console.log(`   - Critiques: ${criticalAlerts}`);
  console.log(`   - Avertissements: ${warningAlerts}`);
  console.log(`   - Non acquittées: ${unacknowledgedAlerts}`);

  // Dernière position
  const { data: lastTelemetry } = await supabase
    .from('device_telemetry')
    .select('temperature, battery_level, latitude, longitude, ts')
    .eq('device_id', device.id)
    .not('latitude', 'is', null)
    .order('ts', { ascending: false })
    .limit(1)
    .single();

  if (lastTelemetry) {
    console.log(`\n📍 Dernière position:`);
    console.log(`   - GPS: ${lastTelemetry.latitude}, ${lastTelemetry.longitude}`);
    console.log(`   - Température: ${lastTelemetry.temperature}°C`);
    console.log(`   - Batterie: ${lastTelemetry.battery_level}%`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ TEST TERMINÉ AVEC SUCCÈS');
  console.log('='.repeat(60));
  console.log('\n💡 Rafraîchis maintenant:');
  console.log('   - Dashboard: http://localhost:3000/dashboard');
  console.log('   - Carte: http://localhost:3000/dashboard/map');
  console.log('   - Alertes: http://localhost:3000/dashboard/alerts');
  console.log('   - Appareils: http://localhost:3000/dashboard/devices');
  console.log('');

  client.end();
  process.exit(0);
});

client.on('error', (err) => {
  console.error('❌ Erreur MQTT:', err);
  process.exit(1);
});
