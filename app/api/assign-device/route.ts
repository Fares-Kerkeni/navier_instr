import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { deviceId, laboratoryId } = await request.json()

    if (!deviceId || !laboratoryId) {
      return NextResponse.json(
        { error: 'deviceId et laboratoryId requis' },
        { status: 400 }
      )
    }

    // Utiliser SERVICE ROLE pour bypasser RLS
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Mettre à jour l'appareil
    const { data, error } = await supabaseAdmin
      .from('devices')
      .update({ laboratory_id: laboratoryId })
      .eq('id', deviceId)
      .select()
      .single()

    if (error) {
      console.error('Erreur assignation:', error)
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('Erreur API assign-device:', error)
    return NextResponse.json(
      { error: error.message || 'Erreur serveur' },
      { status: 500 }
    )
  }
}
