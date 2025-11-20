require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function applyMigration() {
  console.log('\n🚀 Application de la migration 007_create_device_claims...\n');

  try {
    // Lire le fichier de migration
    const migrationPath = path.join(__dirname, 'supabase', 'migrations', '007_create_device_claims.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    // Exécuter la migration via RPC
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      console.error('❌ Erreur lors de l\'application de la migration:', error);

      // Si exec_sql n'existe pas, on essaie d'exécuter directement
      console.log('\n⚠️  La fonction exec_sql n\'existe pas.');
      console.log('📋 Voici le SQL à exécuter manuellement dans le SQL Editor de Supabase:\n');
      console.log('='.repeat(80));
      console.log(sql);
      console.log('='.repeat(80));
      console.log('\n💡 Allez sur: https://supabase.com/dashboard/project/_/sql/new');
    } else {
      console.log('✅ Migration appliquée avec succès!');
      console.log('\n📊 Vérification de la table device_claims...');

      // Vérifier que la table existe
      const { count, error: countError } = await supabase
        .from('device_claims')
        .select('*', { count: 'exact', head: true });

      if (countError) {
        console.error('❌ Erreur lors de la vérification:', countError);
      } else {
        console.log(`✅ Table device_claims créée avec ${count || 0} enregistrements`);
      }
    }
  } catch (err) {
    console.error('❌ Erreur:', err.message);
  }
}

applyMigration().then(() => process.exit(0));
