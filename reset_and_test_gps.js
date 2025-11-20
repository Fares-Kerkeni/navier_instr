require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const { exec } = require('child_process');
const util = require('util');

const execPromise = util.promisify(exec);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function resetAndTest() {
  console.log('\n🧹 NETTOYAGE ET TEST GPS AVEC POSITION FIXE\n');
  console.log('='.repeat(60));

  try {
    // Récupérer le device
    const { data: device } = await supabase
      .from('devices')
      .select('id, serial_number, name')
      .eq('serial_number', 'test')
      .single();

    if (!device) {
      console.log('❌ Appareil "test" non trouvé');
      return;
    }

    console.log(`\n✅ Appareil trouvé: ${device.name} (${device.serial_number})`);

    // Supprimer l'ancienne télémétrie
    console.log('\n📋 Étape 1: Suppression de l\'ancienne télémétrie');
    const { error: deleteTelemetryError } = await supabase
      .from('device_telemetry')
      .delete()
      .eq('device_id', device.id);

    if (deleteTelemetryError) {
      console.log('❌ Erreur suppression télémétrie:', deleteTelemetryError.message);
      return;
    }

    console.log('✅ Ancienne télémétrie supprimée');

    // Supprimer les anciennes alertes
    console.log('\n📋 Étape 2: Suppression des anciennes alertes');
    const { error: deleteAlertsError } = await supabase
      .from('alerts')
      .delete()
      .eq('device_id', device.id);

    if (deleteAlertsError) {
      console.log('❌ Erreur suppression alertes:', deleteAlertsError.message);
      return;
    }

    console.log('✅ Anciennes alertes supprimées');

    // Lancer le script de test avec position GPS fixe
    console.log('\n📋 Étape 3: Envoi de nouvelles données avec GPS FIXE');
    console.log('='.repeat(60));
    console.log('');

    const { stdout, stderr } = await execPromise('node send_complete_test_data.js');
    console.log(stdout);
    if (stderr) console.error(stderr);

    // Vérification finale des positions
    console.log('\n='.repeat(60));
    console.log('📊 VÉRIFICATION FINALE DES POSITIONS GPS');
    console.log('='.repeat(60));

    const { data: positions } = await supabase
      .from('device_telemetry')
      .select('latitude, longitude')
      .eq('device_id', device.id)
      .not('latitude', 'is', null)
      .not('longitude', 'is', null)
      .order('ts', { ascending: false })
      .limit(10);

    if (positions && positions.length > 0) {
      const uniquePositions = new Set(
        positions.map(p => `${p.latitude},${p.longitude}`)
      );

      console.log(`\n✅ ${positions.length} positions GPS trouvées`);
      console.log(`✅ Positions uniques: ${uniquePositions.size}`);

      if (uniquePositions.size === 1) {
        console.log('\n🎉 SUCCÈS: Toutes les positions sont IDENTIQUES');
        console.log(`   Position GPS fixe: ${positions[0].latitude}, ${positions[0].longitude}`);
        console.log('   → La carte n\'affichera plus de mouvement');
      } else {
        console.log('\n⚠️  ATTENTION: Les positions varient encore');
        console.log(`   Variation: ${uniquePositions.size} positions différentes`);
      }
    }

    console.log('\n='.repeat(60));
    console.log('✅ PROCESSUS TERMINÉ');
    console.log('='.repeat(60));
    console.log('\n💡 Rafraîchis maintenant la carte:');
    console.log('   → http://localhost:3000/dashboard/map');
    console.log('');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }

  process.exit(0);
}

resetAndTest();
