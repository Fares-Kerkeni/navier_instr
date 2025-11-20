require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAllData() {
  console.log('\n🔍 VÉRIFICATION COMPLÈTE DES DONNÉES\n');
  console.log('='.repeat(60));

  try {
    // Vérifier les appareils
    const { data: devices, error: devicesError } = await supabase
      .from('devices')
      .select('*');

    console.log('\n📱 APPAREILS:');
    console.log(`   Total: ${devices?.length || 0}`);
    if (devices && devices.length > 0) {
      devices.forEach((d, i) => {
        console.log(`   ${i + 1}. ${d.name || d.serial_number} - Status: ${d.status}`);
      });
    }

    // Vérifier la télémétrie
    const { data: telemetry, error: telError } = await supabase
      .from('device_telemetry')
      .select('id, device_id, temperature, battery_level, latitude, longitude, created_at')
      .order('created_at', { ascending: false })
      .limit(10);

    console.log('\n📊 TÉLÉMÉTRIE:');
    console.log(`   Derniers 10 enregistrements:`);
    if (telemetry && telemetry.length > 0) {
      telemetry.forEach((t, i) => {
        console.log(`   ${i + 1}. Temp: ${t.temperature}°C, Batt: ${t.battery_level}%, GPS: ${t.latitude ? 'Oui' : 'Non'}`);
      });
    } else {
      console.log('   ❌ Aucune télémétrie trouvée');
    }

    // Vérifier les alertes
    const { data: alerts } = await supabase
      .from('alerts')
      .select('id, severity, is_acknowledged')
      .order('created_at', { ascending: false });

    console.log('\n⚠️  ALERTES:');
    console.log(`   Total: ${alerts?.length || 0}`);
    if (alerts && alerts.length > 0) {
      const critical = alerts.filter(a => a.severity === 'critical').length;
      const warning = alerts.filter(a => a.severity === 'warning').length;
      const unack = alerts.filter(a => !a.is_acknowledged).length;
      console.log(`   Critiques: ${critical}`);
      console.log(`   Avertissements: ${warning}`);
      console.log(`   Non acquittées: ${unack}`);
    }

    // Vérifier les laboratoires
    const { data: labs } = await supabase
      .from('laboratories')
      .select('*');

    console.log('\n🏢 LABORATOIRES:');
    console.log(`   Total: ${labs?.length || 0}`);
    if (labs && labs.length > 0) {
      labs.forEach((l, i) => {
        console.log(`   ${i + 1}. ${l.name}`);
      });
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ VÉRIFICATION TERMINÉE\n');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }

  process.exit(0);
}

checkAllData();
