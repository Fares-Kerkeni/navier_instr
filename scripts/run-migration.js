const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Charger les variables d'environnement
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variables d\'environnement manquantes')
  console.error('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗')
  console.error('SUPABASE_SERVICE_ROLE_KEY ou NEXT_PUBLIC_SUPABASE_ANON_KEY:', supabaseKey ? '✓' : '✗')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function runMigration() {
  console.log('🚀 Exécution de la migration 005_fix_laboratory_invites_rls.sql...\n')

  const migrationPath = path.join(__dirname, '../supabase/migrations/005_fix_laboratory_invites_rls.sql')
  const sql = fs.readFileSync(migrationPath, 'utf8')

  try {
    // Exécuter la migration
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql })

    if (error) {
      console.error('❌ Erreur lors de l\'exécution de la migration:')
      console.error(error)
      console.log('\n⚠️  La fonction exec_sql n\'existe peut-être pas.')
      console.log('📋 Copie le SQL ci-dessous et exécute-le manuellement dans l\'éditeur SQL de Supabase:\n')
      console.log('=' .repeat(80))
      console.log(sql)
      console.log('=' .repeat(80))
      process.exit(1)
    }

    console.log('✅ Migration exécutée avec succès!')
    console.log(data)
  } catch (err) {
    console.error('❌ Erreur:', err.message)
    console.log('\n📋 Copie le SQL ci-dessous et exécute-le manuellement dans l\'éditeur SQL de Supabase:\n')
    console.log('=' .repeat(80))
    console.log(sql)
    console.log('=' .repeat(80))
  }
}

runMigration()
