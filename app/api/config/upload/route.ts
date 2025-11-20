import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { calculateFileHash } from '@/lib/types/config.types'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Vérifier l'authentification
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    // Utiliser Service Role pour bypasser RLS
    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Récupérer les données du formulaire
    const formData = await request.formData()
    const file = formData.get('file') as File
    const model_name = formData.get('model_name') as string
    const manufacturer_id = formData.get('manufacturer_id') as string
    const version = formData.get('version') as string
    const version_name = formData.get('version_name') as string | null
    const description = formData.get('description') as string | null
    const changelog = formData.get('changelog') as string | null
    const is_stable = formData.get('is_stable') === 'true'
    const config_metadata = formData.get('config_metadata')
      ? JSON.parse(formData.get('config_metadata') as string)
      : {}

    // Validation
    if (!file) {
      return NextResponse.json(
        { error: 'Fichier requis' },
        { status: 400 }
      )
    }

    if (!model_name || !manufacturer_id || !version) {
      return NextResponse.json(
        { error: 'Nom du modèle, fabricant et version requis' },
        { status: 400 }
      )
    }

    // Vérifier que l'utilisateur appartient au fabricant
    const { data: userManufacturer, error: userMfgError } = await supabaseAdmin
      .from('user_manufacturers')
      .select('*')
      .eq('user_id', user.id)
      .eq('manufacturer_id', manufacturer_id)
      .single()

    if (userMfgError || !userManufacturer) {
      return NextResponse.json(
        { error: 'Accès refusé à ce fabricant' },
        { status: 403 }
      )
    }

    // Vérifier que la version n'existe pas déjà
    const { data: existingVersion } = await supabaseAdmin
      .from('device_config_versions')
      .select('id')
      .eq('model_name', model_name)
      .eq('manufacturer_id', manufacturer_id)
      .eq('version', version)
      .single()

    if (existingVersion) {
      return NextResponse.json(
        { error: `La version ${version} existe déjà pour le modèle ${model_name}` },
        { status: 409 }
      )
    }

    // Calculer le hash du fichier
    const fileHash = await calculateFileHash(file)

    // Générer le chemin de stockage
    const fileName = file.name
    const filePath = `${manufacturer_id}/${model_name}/${version}/${fileName}`

    // Uploader le fichier dans Supabase Storage
    // Forcer le type MIME à application/octet-stream pour les fichiers .bin
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('device-configs')
      .upload(filePath, file, {
        contentType: 'application/octet-stream',
        upsert: false
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json(
        { error: `Erreur lors de l'upload: ${uploadError.message}` },
        { status: 500 }
      )
    }

    // Créer l'entrée dans device_config_versions
    const { data: configVersion, error: dbError } = await supabaseAdmin
      .from('device_config_versions')
      .insert({
        model_name,
        manufacturer_id,
        version,
        version_name: version_name || null,
        description: description || null,
        changelog: changelog || null,
        file_path: filePath,
        file_name: fileName,
        file_size: file.size,
        file_hash: fileHash,
        config_metadata,
        is_active: true,
        is_stable,
        is_deprecated: false,
        created_by: user.id
      })
      .select()
      .single()

    if (dbError) {
      // Supprimer le fichier si erreur BD
      await supabaseAdmin.storage.from('device-configs').remove([filePath])

      console.error('Database error:', dbError)
      return NextResponse.json(
        { error: `Erreur lors de la création: ${dbError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: configVersion,
        message: 'Configuration uploadée avec succès'
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Erreur serveur inattendue' },
      { status: 500 }
    )
  }
}
