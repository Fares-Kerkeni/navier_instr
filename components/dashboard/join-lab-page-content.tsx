'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { createClient } from '@/lib/supabase/client'

type Profile = Database['public']['Tables']['profiles']['Row']
type LabMode = 'choose' | 'create-lab' | 'join-lab'

interface JoinLabPageContentProps {
  user: User
  profile: Profile | null
}

export function JoinLabPageContent({ user, profile }: JoinLabPageContentProps) {
  const [mode, setMode] = useState<LabMode>('choose')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  // Pour créer un labo
  const [labName, setLabName] = useState('')
  const [labDescription, setLabDescription] = useState('')

  // Pour rejoindre un labo
  const [inviteCode, setInviteCode] = useState('')

  const router = useRouter()
  const supabase = createClient()

  const generateInviteCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  const handleCreateLab = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Utiliser la fonction PostgreSQL pour créer le labo + admin + code (contourne RLS)
      const { data, error: rpcError } = await supabase
        .rpc('create_laboratory_with_admin', {
          usr_id: user.id,
          lab_name: labName,
          lab_description: labDescription,
          contact_email: user.email
        })

      if (rpcError) throw rpcError

      const result = data[0]
      setMessage(`Laboratoire créé avec succès! Code d'invitation: ${result.invite_code}`)

      // Rediriger vers le dashboard après 2 secondes
      setTimeout(() => {
        router.push('/dashboard')
        router.refresh()
      }, 2000)

    } catch (err: any) {
      console.error('Erreur création labo:', err)
      setError(err.message || 'Erreur lors de la création du laboratoire')
    } finally {
      setLoading(false)
    }
  }

  const handleJoinLab = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Vérifier le code d'invitation
      const { data: invite, error: inviteError } = await supabase
        .from('laboratory_invites')
        .select('*, laboratory:laboratories(*)')
        .eq('code', inviteCode.toUpperCase())
        .eq('is_active', true)
        .single()

      if (inviteError || !invite) {
        throw new Error('Code d\'invitation invalide ou inactif')
      }

      // Vérifier si le code n'est pas expiré
      if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
        throw new Error('Code d\'invitation expiré')
      }

      // Vérifier le nombre d'utilisations max
      if (invite.max_uses && invite.uses >= invite.max_uses) {
        throw new Error('Code d\'invitation: nombre maximum d\'utilisations atteint')
      }

      // Associer l'utilisateur au labo
      const { error: userLabError } = await supabase
        .from('user_laboratories')
        .insert({
          user_id: user.id,
          laboratory_id: invite.laboratory_id,
          is_admin: false
        })

      if (userLabError) throw userLabError

      // Incrémenter le compteur d'utilisations
      await supabase
        .from('laboratory_invites')
        .update({ uses: (invite.uses || 0) + 1 })
        .eq('id', invite.id)

      setMessage(`Vous avez rejoint le laboratoire "${invite.laboratory.name}" avec succès!`)

      // Rediriger vers le dashboard après 2 secondes
      setTimeout(() => {
        router.push('/dashboard')
        router.refresh()
      }, 2000)

    } catch (err: any) {
      console.error('Erreur rejoindre labo:', err)
      setError(err.message || 'Erreur lors de la jointure du laboratoire')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="bg-card rounded-lg border border-border p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Bienvenue sur Cloud Code</h1>
              <p className="text-muted-foreground mt-1">
                Connecté en tant que <span className="font-medium text-white">{profile?.full_name || user.email}</span>
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-white border border-border rounded-lg hover:bg-accent"
            >
              Se déconnecter
            </button>
          </div>
        </div>

        {/* Alert */}
        <div className="bg-blue-500/10 border-l-4 border-blue-500 p-4 mb-6 rounded">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-white">
                <strong>Action requise:</strong> Vous devez créer un laboratoire ou rejoindre un laboratoire existant pour accéder au tableau de bord.
              </p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        {mode === 'choose' && (
          <div className="bg-card rounded-lg border border-border p-8">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              Comment souhaitez-vous continuer ?
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                onClick={() => setMode('create-lab')}
                className="p-6 border-2 border-border rounded-lg hover:border-blue-500 hover:bg-blue-500/5 transition-all text-left group"
              >
                <div className="text-5xl mb-4">🏢</div>
                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-400">
                  Créer un laboratoire
                </h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Créez votre propre laboratoire et invitez votre équipe à vous rejoindre
                </p>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>Code d'invitation généré</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>Vous serez administrateur</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>Gérez votre parc d'appareils</span>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setMode('join-lab')}
                className="p-6 border-2 border-border rounded-lg hover:border-blue-500 hover:bg-blue-500/5 transition-all text-left group"
              >
                <div className="text-5xl mb-4">🔗</div>
                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-400">
                  Rejoindre un laboratoire
                </h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Rejoignez un laboratoire existant avec un code d'invitation
                </p>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>Utilisez un code d'invitation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>Accédez aux appareils partagés</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>Collaborez avec votre équipe</span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {mode === 'create-lab' && (
          <div className="bg-card rounded-lg border border-border p-8">
            <button
              onClick={() => setMode('choose')}
              className="mb-6 text-blue-400 hover:text-blue-300 flex items-center gap-2"
            >
              ← Retour
            </button>

            <h2 className="text-2xl font-bold text-white mb-6">
              🏢 Créer un nouveau laboratoire
            </h2>

            {error && (
              <div className="mb-6 bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {message && (
              <div className="mb-6 bg-blue-500/10 border border-blue-500 text-blue-400 px-4 py-3 rounded">
                {message}
              </div>
            )}

            <form onSubmit={handleCreateLab} className="space-y-6">
              <div>
                <label htmlFor="labName" className="block text-sm font-medium text-white mb-2">
                  Nom du laboratoire *
                </label>
                <input
                  id="labName"
                  type="text"
                  value={labName}
                  onChange={(e) => setLabName(e.target.value)}
                  required
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white"
                  placeholder="EcoLab Paris"
                />
              </div>

              <div>
                <label htmlFor="labDescription" className="block text-sm font-medium text-white mb-2">
                  Description (optionnel)
                </label>
                <textarea
                  id="labDescription"
                  value={labDescription}
                  onChange={(e) => setLabDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white"
                  placeholder="Description de votre laboratoire..."
                />
              </div>

              <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-4">
                <div className="text-sm text-white space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-blue-400">✓</span>
                    <span>Un code d'invitation sera généré automatiquement</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-blue-400">✓</span>
                    <span>Vous pourrez le partager avec votre équipe</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-blue-400">✓</span>
                    <span>Vous serez administrateur du laboratoire</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {loading ? 'Création en cours...' : 'Créer mon laboratoire'}
              </button>
            </form>
          </div>
        )}

        {mode === 'join-lab' && (
          <div className="bg-card rounded-lg border border-border p-8">
            <button
              onClick={() => setMode('choose')}
              className="mb-6 text-blue-400 hover:text-blue-300 flex items-center gap-2"
            >
              ← Retour
            </button>

            <h2 className="text-2xl font-bold text-white mb-6">
              🔗 Rejoindre un laboratoire
            </h2>

            {error && (
              <div className="mb-6 bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {message && (
              <div className="mb-6 bg-blue-500/10 border border-blue-500 text-blue-400 px-4 py-3 rounded">
                {message}
              </div>
            )}

            <form onSubmit={handleJoinLab} className="space-y-6">
              <div>
                <label htmlFor="inviteCode" className="block text-sm font-medium text-white mb-2">
                  Code d'invitation *
                </label>
                <input
                  id="inviteCode"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  required
                  maxLength={8}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-2xl tracking-widest text-center text-white"
                  placeholder="ABCD1234"
                />
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Entrez le code fourni par votre administrateur (8 caractères)
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {loading ? 'Vérification en cours...' : 'Rejoindre le laboratoire'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
