require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testLabUser() {
  console.log('\n=== VÉRIFICATION DES UTILISATEURS LABORATOIRE ===\n');

  // Lister tous les utilisateurs laboratoire
  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'laboratory');

  if (!profiles || profiles.length === 0) {
    console.log('❌ Aucun utilisateur laboratoire trouvé\n');
    return;
  }

  console.log(`✅ ${profiles.length} utilisateur(s) laboratoire trouvé(s):\n`);

  for (const profile of profiles) {
    console.log(`👤 ${profile.full_name || profile.email}`);
    console.log(`   ID: ${profile.id}`);
    console.log(`   Email: ${profile.email}`);

    // Vérifier les laboratoires de cet utilisateur
    const { data: userLabs } = await supabase
      .from('user_laboratories')
      .select(`
        laboratory_id,
        laboratory:laboratories(id, name)
      `)
      .eq('user_id', profile.id);

    if (userLabs && userLabs.length > 0) {
      console.log(`   Laboratoires: ${userLabs.length}`);
      userLabs.forEach(ul => {
        console.log(`      - ${ul.laboratory?.name} (${ul.laboratory_id})`);
      });

      // Pour chaque laboratoire, compter les appareils
      for (const userLab of userLabs) {
        const { data: devices, count } = await supabase
          .from('devices')
          .select('id, serial_number', { count: 'exact' })
          .eq('laboratory_id', userLab.laboratory_id);

        console.log(`      Appareils dans "${userLab.laboratory?.name}": ${count || 0}`);
        if (devices && devices.length > 0) {
          devices.forEach(d => {
            console.log(`         • ${d.serial_number}`);
          });
        }
      }
    } else {
      console.log(`   ⚠️  Aucun laboratoire associé`);
    }
    console.log('');
  }

  console.log('\n=== RECOMMANDATION ===\n');
  console.log('Pour tester le dashboard laboratoire:');
  console.log('1. Connectez-vous avec un compte laboratoire');
  console.log('2. Assurez-vous d\'avoir rejoint un laboratoire (table user_laboratories)');
  console.log('3. Vérifiez que des appareils sont assignés à ce laboratoire\n');
}

testLabUser().then(() => process.exit(0));
