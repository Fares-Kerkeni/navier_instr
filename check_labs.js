require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkLabs() {
  console.log('\n=== VERIFICATION DES LABORATOIRES ===\n');

  const { data: labs, error } = await supabase
    .from('laboratories')
    .select('*')
    .order('name');

  if (error) {
    console.error('Erreur:', error);
  } else {
    console.log(labs.length + ' laboratoire(s) trouve(s):\n');
    labs.forEach(lab => {
      console.log('📍 ' + lab.name);
      console.log('   ID: ' + lab.id);
      console.log('   Adresse: ' + (lab.address || 'Non renseignee'));
      console.log('   Description: ' + (lab.description || 'Aucune'));
      console.log('');
    });
  }

  console.log('\n=== VERIFICATION DES APPAREILS NON ASSIGNES ===\n');

  const { data: devices } = await supabase
    .from('devices')
    .select('id, serial_number, name, status')
    .is('laboratory_id', null);

  console.log((devices ? devices.length : 0) + ' appareil(s) non assigne(s)\n');
  if (devices) {
    devices.forEach(d => {
      console.log('📦 ' + d.serial_number + ' (' + d.status + ')');
    });
  }
}

checkLabs().then(() => process.exit(0));
