require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testManufacturerData() {
  console.log('\n════════════════════════════════════════════════════════');
  console.log('   TEST DONNÉES CONSTRUCTEUR - VUE D\'ENSEMBLE');
  console.log('════════════════════════════════════════════════════════\n');

  // Test exact de ce que fait la page
  console.log('📋 ÉTAPE 1: Récupération des appareils\n');

  const { data: devices, error: devicesError } = await supabaseAdmin
    .from('devices')
    .select(`
      id,
      serial_number,
      name,
      model,
      firmware_version,
      status,
      laboratory_id,
      created_at,
      updated_at,
      laboratory:laboratories(id, name)
    `)
    .order('created_at', { ascending: false });

  if (devicesError) {
    console.error('❌ Erreur devices:', devicesError);
  } else {
    console.log(`✅ ${devices?.length || 0} appareil(s) récupéré(s)`);

    if (devices && devices.length > 0) {
      console.log('\nPremier appareil:');
      console.log(JSON.stringify(devices[0], null, 2));

      const assigned = devices.filter(d => d.laboratory_id);
      const unassigned = devices.filter(d => !d.laboratory_id);

      console.log(`\n📊 Statistiques:`);
      console.log(`   - Total: ${devices.length}`);
      console.log(`   - Assignés: ${assigned.length}`);
      console.log(`   - Non assignés: ${unassigned.length}`);

      if (assigned.length > 0) {
        console.log('\n🔗 Appareils assignés:');
        assigned.forEach(d => {
          console.log(`   - ${d.serial_number} → ${d.laboratory?.name || 'N/A'}`);
        });
      }

      if (unassigned.length > 0) {
        console.log('\n⚠️  Appareils non assignés:');
        unassigned.forEach(d => {
          console.log(`   - ${d.serial_number}`);
        });
      }
    }
  }

  console.log('\n📋 ÉTAPE 2: Récupération des laboratoires\n');

  const { data: laboratories, error: labsError } = await supabaseAdmin
    .from('laboratories')
    .select('id, name, description')
    .order('name', { ascending: true });

  if (labsError) {
    console.error('❌ Erreur laboratories:', labsError);
  } else {
    console.log(`✅ ${laboratories?.length || 0} laboratoire(s) récupéré(s)`);

    if (laboratories && laboratories.length > 0) {
      console.log('\nLaboratoires:');
      laboratories.forEach((lab, idx) => {
        console.log(`   ${idx + 1}. ${lab.name} (${lab.id})`);
      });
    }
  }

  console.log('\n════════════════════════════════════════════════════════');
  console.log('                    DIAGNOSTIC');
  console.log('════════════════════════════════════════════════════════\n');

  if (!devices || devices.length === 0) {
    console.log('❌ PROBLÈME: Aucun appareil trouvé dans la base');
    console.log('   Solution: Ajouter des appareils ou vérifier les données\n');
  } else {
    console.log('✅ Données OK: Les appareils existent dans la base');
    console.log('   Si la page affiche "0", le problème vient de:');
    console.log('   1. La page serveur ne récupère pas les données');
    console.log('   2. Les données ne sont pas passées aux props du composant');
    console.log('   3. Le composant client a un problème de rendu\n');
  }

  if (!laboratories || laboratories.length === 0) {
    console.log('❌ PROBLÈME: Aucun laboratoire trouvé');
  } else {
    console.log(`✅ ${laboratories.length} laboratoire(s) disponible(s)`);
  }
}

testManufacturerData().then(() => process.exit(0));
