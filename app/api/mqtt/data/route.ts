import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getMqttClient, subscribeTopic, type DeviceData } from '@/lib/mqtt/mqtt-client'

// Initialiser le client MQTT au démarrage
getMqttClient()

// S'abonner aux données des appareils
subscribeTopic('devices/+/data', async (data: DeviceData) => {
  console.log('📥 Received device data:', data)

  try {
    const supabase = await createClient()

    // 1. Mettre à jour le statut de l'appareil
    await supabase
      .from('devices')
      .update({
        status: data.status,
        battery_level: data.battery,
        last_seen: data.timestamp,
        updated_at: new Date().toISOString()
      })
      .eq('id', data.device_id)

    // 2. Enregistrer les mesures
    await supabase
      .from('measurements')
      .insert({
        device_id: data.device_id,
        temperature: data.data.temperature,
        pressure: data.data.pressure,
        humidity: data.data.humidity,
        pm25: data.data.pm25,
        pm10: data.data.pm10,
        measured_at: data.timestamp
      })

    console.log('✅ Device data saved to database')
  } catch (error) {
    console.error('❌ Error saving device data:', error)
  }
})

// Endpoint pour récupérer les dernières données
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { searchParams } = new URL(request.url)
    const deviceId = searchParams.get('device_id')
    const limit = parseInt(searchParams.get('limit') || '100')

    let query = supabase
      .from('measurements')
      .select('*')
      .order('measured_at', { ascending: false })
      .limit(limit)

    if (deviceId) {
      query = query.eq('device_id', deviceId)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('Error fetching measurements:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// Endpoint pour publier manuellement des données (pour tests)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const supabase = await createClient()

    // Valider les données
    if (!body.device_id || !body.data) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Enregistrer les mesures
    const { error } = await supabase
      .from('measurements')
      .insert({
        device_id: body.device_id,
        temperature: body.data.temperature,
        pressure: body.data.pressure,
        humidity: body.data.humidity,
        pm25: body.data.pm25,
        pm10: body.data.pm10,
        measured_at: body.timestamp || new Date().toISOString()
      })

    if (error) throw error

    // Mettre à jour le statut de l'appareil
    await supabase
      .from('devices')
      .update({
        status: body.status || 'active',
        battery_level: body.battery,
        last_seen: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', body.device_id)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error saving measurement:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
