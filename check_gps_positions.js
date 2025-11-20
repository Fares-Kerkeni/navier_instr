require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkGPSPositions() {
  console.log('🔍 Vérification des positions GPS dans la base de données...\n');

  // Get the "test" device
  const { data: device } = await supabase
    .from('devices')
    .select('id, serial_number, name')
    .eq('serial_number', 'test')
    .single();

  if (!device) {
    console.log('❌ Appareil "test" non trouvé');
    return;
  }

  console.log(`✅ Appareil trouvé: ${device.name} (${device.serial_number})\n`);

  // Get last 10 GPS positions
  const { data: positions, error } = await supabase
    .from('device_telemetry')
    .select('ts, latitude, longitude, temperature, battery_level, created_at')
    .eq('device_id', device.id)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null)
    .order('ts', { ascending: false })
    .limit(10);

  if (error) {
    console.log('❌ Erreur:', error.message);
    return;
  }

  if (!positions || positions.length === 0) {
    console.log('❌ Aucune position GPS trouvée');
    return;
  }

  console.log(`📍 Dernières ${positions.length} positions GPS:\n`);

  positions.forEach((pos, index) => {
    const date = new Date(pos.created_at);
    console.log(`${index + 1}. ${date.toLocaleString('fr-FR')}`);
    console.log(`   Lat: ${pos.latitude}, Lon: ${pos.longitude}`);
    console.log(`   Temp: ${pos.temperature}°C, Batterie: ${pos.battery_level}%\n`);
  });

  // Check if positions are identical or varying
  const uniquePositions = new Set(
    positions.map(p => `${p.latitude},${p.longitude}`)
  );

  console.log('\n📊 Analyse:');
  console.log(`   Total de positions: ${positions.length}`);
  console.log(`   Positions uniques: ${uniquePositions.size}`);

  if (uniquePositions.size === 1) {
    console.log('\n✅ Toutes les positions sont IDENTIQUES');
    console.log('   → Pas de mouvement attendu sur la carte');
  } else {
    console.log('\n⚠️  Les positions VARIENT');
    console.log('   → Cela explique le mouvement sur la carte');

    // Calculate variation
    const lats = positions.map(p => p.latitude);
    const lons = positions.map(p => p.longitude);
    const latRange = (Math.max(...lats) - Math.min(...lats)).toFixed(6);
    const lonRange = (Math.max(...lons) - Math.min(...lons)).toFixed(6);

    console.log(`\n   Variation latitude: ±${latRange}°`);
    console.log(`   Variation longitude: ±${lonRange}°`);
    console.log(`   Distance approximative: ~${(parseFloat(latRange) * 111000).toFixed(0)}m`);
  }

  // Show what the map would display (last position)
  console.log('\n🗺️  Position affichée sur la carte (dernière):');
  console.log(`   Lat: ${positions[0].latitude}, Lon: ${positions[0].longitude}`);
  console.log(`   ${new Date(positions[0].created_at).toLocaleString('fr-FR')}`);
}

checkGPSPositions()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Erreur:', err);
    process.exit(1);
  });
