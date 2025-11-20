require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkDeviceAssignment() {
  // Chercher l'appareil "test"
  const serialNumber = process.argv[2] || 'test';

  console.log(`\n🔍 Recherche de l'appareil: ${serialNumber}\n`);

  const { data: device, error } = await supabase
    .from('devices')
    .select(`
      id,
      serial_number,
      name,
      status,
      laboratory_id,
      laboratory:laboratories(id, name),
      created_at,
      updated_at
    `)
    .eq('serial_number', serialNumber)
    .single();

  if (error) {
    console.error('❌ Erreur:', error.message);
    return;
  }

  if (!device) {
    console.log('❌ Appareil introuvable');
    return;
  }

  console.log('📦 Appareil trouvé:');
  console.log(`   Serial: ${device.serial_number}`);
  console.log(`   Nom: ${device.name}`);
  console.log(`   Status: ${device.status}`);
  console.log(`   ID: ${device.id}`);
  console.log('');

  if (device.laboratory_id && device.laboratory) {
    console.log('✅ ASSIGNÉ au laboratoire:');
    console.log(`   Nom: ${device.laboratory.name}`);
    console.log(`   ID: ${device.laboratory.id}`);
  } else if (device.laboratory_id) {
    console.log('⚠️  laboratory_id existe mais laboratoire non trouvé');
    console.log(`   laboratory_id: ${device.laboratory_id}`);
  } else {
    console.log('❌ NON ASSIGNÉ (laboratory_id = null)');
  }

  console.log('');
  console.log('📅 Dates:');
  console.log(`   Créé: ${new Date(device.created_at).toLocaleString('fr-FR')}`);
  console.log(`   Modifié: ${new Date(device.updated_at).toLocaleString('fr-FR')}`);
  console.log('');
}

checkDeviceAssignment().then(() => process.exit(0));
