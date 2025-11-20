require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

// Test avec SERVICE ROLE KEY (bypass RLS)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testAccess() {
  console.log('\n=== TEST 1: Avec SERVICE ROLE KEY (Admin - Bypass RLS) ===\n');

  const { data: labsAdmin, error: errorAdmin } = await supabaseAdmin
    .from('laboratories')
    .select('id, name, address, description')
    .order('name');

  if (errorAdmin) {
    console.error('❌ Erreur avec SERVICE ROLE:', errorAdmin);
  } else {
    console.log(`✅ ${labsAdmin.length} laboratoire(s) trouvé(s) avec SERVICE ROLE`);
    labsAdmin.forEach(lab => {
      console.log(`   - ${lab.name} (${lab.id})`);
    });
  }

  console.log('\n=== Vérification des RLS Policies sur laboratories ===\n');

  // Vérifier si RLS est activé
  const { data: rlsStatus } = await supabaseAdmin
    .rpc('exec_sql', {
      sql_query: `
        SELECT relname, relrowsecurity
        FROM pg_class
        WHERE relname = 'laboratories';
      `
    })
    .catch(() => ({ data: null }));

  if (rlsStatus) {
    console.log('RLS Status:', rlsStatus);
  }

  // Lister les policies
  const { data: policies } = await supabaseAdmin
    .from('pg_policies')
    .select('*')
    .eq('tablename', 'laboratories')
    .catch(() => ({ data: [] }));

  if (policies && policies.length > 0) {
    console.log(`\n📋 ${policies.length} policy/policies trouvée(s) sur laboratories:`);
    policies.forEach(p => {
      console.log(`   - ${p.policyname} (${p.cmd})`);
      console.log(`     Roles: ${p.roles}`);
      console.log(`     Using: ${p.qual || 'N/A'}`);
      console.log('');
    });
  } else {
    console.log('⚠️  Aucune policy trouvée - Les policies ne sont peut-être pas accessibles via cette méthode');
  }

  console.log('\n=== RECOMMANDATION ===\n');
  console.log('Si les laboratoires ne s\'affichent pas dans l\'interface:');
  console.log('1. ✅ Les données existent (confirmé ci-dessus)');
  console.log('2. ❌ Probable: RLS bloque l\'accès pour les manufacturers');
  console.log('\nSOLUTION: Ajouter une RLS policy pour permettre aux manufacturers de voir TOUS les laboratoires');
  console.log('\nSQL à exécuter dans Supabase SQL Editor:');
  console.log('================================================================================');
  console.log(`
-- Policy: Allow manufacturers to view all laboratories (needed for device assignment)
CREATE POLICY "Manufacturers can view all laboratories" ON laboratories
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'manufacturer'
        )
    );
  `);
  console.log('================================================================================');
}

testAccess().then(() => process.exit(0));
