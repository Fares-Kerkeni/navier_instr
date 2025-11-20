require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testLabDashboard() {
  console.log('\n════════════════════════════════════════════════════════');
  console.log('   TEST DASHBOARD LABORATOIRE - DONNÉES RÉELLES');
  console.log('════════════════════════════════════════════════════════\n');

  // Simuler la requête du dashboard pour le laboratoire "mon la bo labo"
  const testLabId = '1503162a-0168-459a-b65f-0c2073db4967'; // L'ID du laboratoire de test

  console.log(`📋 Récupération des données pour le laboratoire: ${testLabId}\n`);

  // 1. Récupérer les appareils du laboratoire
  const { data: devices, error: devicesError } = await supabaseAdmin
    .from('devices')
    .select(`
      id,
      serial_number,
      name,
      model,
      status,
      laboratory_id,
      created_at
    `)
    .eq('laboratory_id', testLabId)
    .order('created_at', { ascending: false });

  if (devicesError) {
    console.error('❌ Erreur devices:', devicesError);
  } else {
    console.log(`✅ Appareils récupérés: ${devices?.length || 0}`);
    if (devices && devices.length > 0) {
      devices.forEach(d => {
        console.log(`   - ${d.serial_number} (${d.name}) - Status: ${d.status}`);
      });
    }
  }

  let alerts = null;
  let telemetry = null;

  // 2. Récupérer les alertes non acquittées
  if (devices && devices.length > 0) {
    const deviceIds = devices.map(d => d.id);

    const { data: alertsData, error: alertsError } = await supabaseAdmin
      .from('alerts')
      .select('id, severity, is_acknowledged')
      .eq('is_acknowledged', false)
      .in('device_id', deviceIds);

    alerts = alertsData;

    if (alertsError) {
      console.error('\n❌ Erreur alerts:', alertsError);
    } else {
      console.log(`\n✅ Alertes non acquittées: ${alerts?.length || 0}`);
      if (alerts && alerts.length > 0) {
        alerts.forEach(a => {
          console.log(`   - Severity: ${a.severity}`);
        });
      }
    }

    // 3. Récupérer la télémétrie récente
    const { data: telemetryData, error: telemetryError } = await supabaseAdmin
      .from('device_telemetry')
      .select('id, battery_level')
      .in('device_id', deviceIds)
      .limit(100);

    telemetry = telemetryData;

    if (telemetryError) {
      console.error('\n❌ Erreur telemetry:', telemetryError);
    } else {
      console.log(`\n✅ Mesures de télémétrie: ${telemetry?.length || 0}`);

      if (telemetry && telemetry.length > 0) {
        const batteryLevels = telemetry
          .filter(t => t.battery_level !== null && t.battery_level !== undefined)
          .map(t => t.battery_level);

        if (batteryLevels.length > 0) {
          const avgBattery = Math.round(
            batteryLevels.reduce((a, b) => a + b, 0) / batteryLevels.length
          );
          console.log(`   - Batterie moyenne: ${avgBattery}%`);
        }
      }
    }
  }

  console.log('\n════════════════════════════════════════════════════════');
  console.log('                    RÉSUMÉ DASHBOARD');
  console.log('════════════════════════════════════════════════════════\n');

  const activeDevices = devices?.filter(d => d.status === 'active').length || 0;
  console.log(`📊 Appareils Actifs: ${activeDevices}`);
  console.log(`📊 Mesures Collectées: ${telemetry?.length || 0}`);
  console.log(`📊 Alertes: ${alerts?.length || 0}`);

  console.log('\n✅ Ces valeurs devraient maintenant s\'afficher sur le dashboard!\n');
}

testLabDashboard().then(() => process.exit(0)).catch(err => {
  console.error('Erreur:', err);
  process.exit(1);
});
