require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkDeviceData() {
  console.log('\n🔍 VÉRIFICATION DES DONNÉES DE L\'APPAREIL\n');
  console.log('='.repeat(60));

  try {
    // Récupérer l'appareil "test"
    const { data: device, error: deviceError } = await supabase
      .from('devices')
      .select('*')
      .eq('name', 'test')
      .single();

    if (deviceError) {
      console.log('❌ Erreur lors de la récupération de l\'appareil:', deviceError.message);
      process.exit(1);
    }

    console.log('\n📱 APPAREIL:');
    console.log(`   ID: ${device.id}`);
    console.log(`   Nom: ${device.name}`);
    console.log(`   Série: ${device.serial_number}`);
    console.log(`   Status: ${device.status}`);
    console.log(`   Laboratoire ID: ${device.laboratory_id}`);

    // Récupérer TOUTES les données de télémétrie pour cet appareil
    const { data: allTelemetry, error: telError } = await supabase
      .from('device_telemetry')
      .select('*')
      .eq('device_id', device.id)
      .order('created_at', { ascending: false });

    console.log('\n📊 TÉLÉMÉTRIE:');
    console.log(`   Total: ${allTelemetry?.length || 0} enregistrements`);

    if (allTelemetry && allTelemetry.length > 0) {
      console.log('\n   📅 Dates des enregistrements:');
      console.log(`   Plus récent: ${allTelemetry[0].created_at}`);
      console.log(`   Plus ancien: ${allTelemetry[allTelemetry.length - 1].created_at}`);

      console.log('\n   📈 Derniers 5 enregistrements:');
      allTelemetry.slice(0, 5).forEach((t, i) => {
        console.log(`   ${i + 1}. ${t.created_at}`);
        console.log(`      Temp: ${t.temperature}°C, Humid: ${t.humidity}%, Batt: ${t.battery_level}%`);
        console.log(`      GPS: ${t.latitude ? `${t.latitude}, ${t.longitude}` : 'Non'}`);
      });

      // Vérifier combien sont dans les 7 derniers jours
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentData = allTelemetry.filter(t => new Date(t.created_at) >= sevenDaysAgo);
      console.log(`\n   ⏰ Dans les 7 derniers jours: ${recentData.length} enregistrements`);

      // Vérifier combien sont dans les 24 dernières heures
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const last24h = allTelemetry.filter(t => new Date(t.created_at) >= oneDayAgo);
      console.log(`   ⏰ Dans les 24 dernières heures: ${last24h.length} enregistrements`);
    } else {
      console.log('   ❌ Aucune télémétrie trouvée');
    }

    // Récupérer les alertes
    const { data: alerts } = await supabase
      .from('alerts')
      .select('*')
      .eq('device_id', device.id)
      .order('created_at', { ascending: false });

    console.log('\n⚠️  ALERTES:');
    console.log(`   Total: ${alerts?.length || 0}`);
    if (alerts && alerts.length > 0) {
      const unack = alerts.filter(a => !a.is_acknowledged).length;
      console.log(`   Non acquittées: ${unack}`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ VÉRIFICATION TERMINÉE\n');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }

  process.exit(0);
}

checkDeviceData();
