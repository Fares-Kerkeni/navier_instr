require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function insertTestData() {
  console.log('\n🚀 INSERTION DIRECTE DE DONNÉES DE TEST\n');
  console.log('=' .repeat(60));

  // 1. Récupérer l'appareil
  const { data: device } = await supabaseAdmin
    .from('devices')
    .select('id, serial_number, name')
    .eq('serial_number', 'test')
    .single();

  if (!device) {
    console.error('❌ Appareil "test" non trouvé');
    process.exit(1);
  }

  console.log(`✅ Appareil: ${device.name} (ID: ${device.id})\n`);

  // 2. Activer l'appareil
  await supabaseAdmin
    .from('devices')
    .update({ status: 'active' })
    .eq('id', device.id);

  console.log('✅ Appareil activé\n');

  // 3. Insérer 20 enregistrements de télémétrie
  console.log('📊 Insertion de 20 enregistrements de télémétrie...\n');

  const telemetryRecords = [];
  const now = new Date();

  for (let i = 0; i < 20; i++) {
    const timestamp = now.getTime() - i * 60000; // Unix timestamp en millisecondes

    telemetryRecords.push({
      device_id: device.id,
      temperature: parseFloat((20 + Math.random() * 10).toFixed(2)),
      battery_level: Math.max(50, 100 - i * 2.5), // De 100% à 50%
      ts: timestamp, // bigint Unix timestamp
      created_at: new Date(timestamp).toISOString()
    });
  }

  const { data: insertedTelemetry, error: telemetryError } = await supabaseAdmin
    .from('device_telemetry')
    .insert(telemetryRecords)
    .select();

  let avgBattery = 0;

  if (telemetryError) {
    console.error('❌ Erreur insertion télémétrie:', telemetryError);
  } else {
    console.log(`✅ ${insertedTelemetry.length} enregistrements de télémétrie insérés`);

    // Afficher les 5 premiers
    console.log('\n📋 Échantillon de données:');
    insertedTelemetry.slice(0, 5).forEach((t, idx) => {
      console.log(`   ${idx + 1}. Temp: ${t.temperature}°C, Battery: ${t.battery_level}%`);
    });

    // Batterie moyenne
    avgBattery = Math.round(
      insertedTelemetry.reduce((sum, t) => sum + t.battery_level, 0) / insertedTelemetry.length
    );
    console.log(`\n   📊 Batterie moyenne: ${avgBattery}%`);
  }

  // 4. Vérifier les alertes existantes
  console.log('\n📋 Vérification des alertes...\n');

  const { data: alerts } = await supabaseAdmin
    .from('alerts')
    .select('id, severity, title, is_acknowledged')
    .eq('device_id', device.id);

  console.log(`✅ ${alerts?.length || 0} alerte(s) trouvée(s)`);
  if (alerts && alerts.length > 0) {
    alerts.forEach((a, idx) => {
      const status = a.is_acknowledged ? '✓' : '✗';
      console.log(`   ${idx + 1}. [${status}] ${a.title} (${a.severity})`);
    });
  }

  // 5. Résumé final
  console.log('\n' + '=' .repeat(60));
  console.log('✅ DONNÉES DE TEST INSÉRÉES AVEC SUCCÈS');
  console.log('=' .repeat(60));
  console.log('\n📊 RÉSUMÉ POUR LE DASHBOARD:');
  console.log(`   - Appareil: ${device.serial_number} (status: active)`);
  console.log(`   - Télémétrie: ${insertedTelemetry?.length || 0} enregistrements`);
  console.log(`   - Alertes: ${alerts?.length || 0} (${alerts?.filter(a => !a.is_acknowledged).length || 0} non acquittées)`);
  if (avgBattery > 0) console.log(`   - Batterie moyenne: ${avgBattery}%`);
  console.log('\n💡 Rafraîchis maintenant le dashboard: http://localhost:3000/dashboard');
  console.log('   Tu devrais voir:');
  console.log('   - Appareils Actifs: 1');
  console.log(`   - Mesures Collectées: ${insertedTelemetry?.length || 0}`);
  console.log(`   - Alertes: ${alerts?.filter(a => !a.is_acknowledged).length || 0}`);
  if (avgBattery > 0) console.log(`   - Batterie Moyenne: ${avgBattery}%`);
  console.log('');

  process.exit(0);
}

insertTestData().catch(err => {
  console.error('❌ Erreur:', err);
  process.exit(1);
});
