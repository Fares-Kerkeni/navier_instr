'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type SignupMode = 'choose' | 'create-lab' | 'join-lab'

export function SignupForm() {
  const [mode, setMode] = useState<SignupMode>('choose')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Pour créer un labo
  const [labName, setLabName] = useState('')
  const [labDescription, setLabDescription] = useState('')

  // Pour rejoindre un labo
  const [inviteCode, setInviteCode] = useState('')

  const router = useRouter()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()

      // 1. Créer l'utilisateur
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          }
        }
      })

      if (authError) throw authError
      if (!authData.user) throw new Error('Erreur lors de la création de l\'utilisateur')

      // 2. Mettre à jour le profil avec le nom complet
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: fullName })
        .eq('id', authData.user.id)

      if (profileError) console.error('Erreur profil:', profileError)

      // 3. Créer ou rejoindre un laboratoire
      if (mode === 'create-lab') {
        // Créer un nouveau laboratoire
        const { data: lab, error: labError } = await supabase
          .from('laboratories')
          .insert({
            name: labName,
            description: labDescription,
            contact_email: email
          })
          .select()
          .single()

        if (labError) throw labError

        // Créer un code d'invitation pour ce labo
        const inviteCode = generateInviteCode()
        const { error: inviteError } = await supabase
          .from('laboratory_invites')
          .insert({
            laboratory_id: lab.id,
            code: inviteCode,
            created_by: authData.user.id,
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 jours
          })

        if (inviteError) console.error('Erreur création code:', inviteError)

        // Associer l'utilisateur au labo en tant qu'admin
        const { error: userLabError } = await supabase
          .from('user_laboratories')
          .insert({
            user_id: authData.user.id,
            laboratory_id: lab.id,
            is_admin: true
          })

        if (userLabError) throw userLabError

      } else if (mode === 'join-lab') {
        // Rejoindre un laboratoire existant avec un code
        const { data: invite, error: inviteError } = await supabase
          .from('laboratory_invites')
          .select('*, laboratory:laboratories(*)')
          .eq('code', inviteCode.toUpperCase())
          .eq('is_active', true)
          .single()

        if (inviteError || !invite) {
          throw new Error('Code d\'invitation invalide ou expiré')
        }

        // Vérifier si le code n'est pas expiré
        if (new Date(invite.expires_at) < new Date()) {
          throw new Error('Code d\'invitation expiré')
        }

        // Associer l'utilisateur au labo
        const { error: userLabError } = await supabase
          .from('user_laboratories')
          .insert({
            user_id: authData.user.id,
            laboratory_id: invite.laboratory_id,
            is_admin: false
          })

        if (userLabError) throw userLabError

        // Incrémenter le compteur d'utilisations
        await supabase
          .from('laboratory_invites')
          .update({ uses: (invite.uses || 0) + 1 })
          .eq('id', invite.id)
      }

      // Rediriger vers le dashboard
      router.push('/dashboard')
      router.refresh()

    } catch (err: any) {
      console.error('Erreur inscription:', err)
      setError(err.message || 'Erreur lors de l\'inscription')
    } finally {
      setLoading(false)
    }
  }

  const generateInviteCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  // Étape 1 : Choix du mode
  if (mode === 'choose') {
    return (
      <div className="bg-white rounded-lg shadow-xl p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
          Comment souhaitez-vous démarrer ?
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            onClick={() => setMode('create-lab')}
            className="p-6 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:shadow-lg transition-all text-left group"
          >
            <div className="text-4xl mb-4">🏢</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600">
              Créer un laboratoire
            </h3>
            <p className="text-gray-600 text-sm">
              Créez votre propre laboratoire et invitez votre équipe à vous rejoindre
            </p>
            <div className="mt-4 text-sm text-gray-500">
              ✓ Code d'invitation généré<br />
              ✓ Vous serez administrateur<br />
              ✓ Gérez votre parc d'appareils
            </div>
          </button>

          <button
            onClick={() => setMode('join-lab')}
            className="p-6 border-2 border-gray-200 rounded-lg hover:border-green-500 hover:shadow-lg transition-all text-left group"
          >
            <div className="text-4xl mb-4">🔗</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-green-600">
              Rejoindre un laboratoire
            </h3>
            <p className="text-gray-600 text-sm">
              Rejoignez un laboratoire existant avec un code d'invitation
            </p>
            <div className="mt-4 text-sm text-gray-500">
              ✓ Utilisez un code d'invitation<br />
              ✓ Accédez aux appareils partagés<br />
              ✓ Collaborez avec votre équipe
            </div>
          </button>
        </div>
      </div>
    )
  }

  // Étape 2 : Formulaire d'inscription
  return (
    <div className="bg-white rounded-lg shadow-xl p-8">
      <button
        onClick={() => setMode('choose')}
        className="mb-6 text-blue-600 hover:text-blue-800 flex items-center gap-2"
      >
        ← Retour
      </button>

      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        {mode === 'create-lab' ? '🏢 Créer un laboratoire' : '🔗 Rejoindre un laboratoire'}
      </h2>

      <form onSubmit={handleSignup} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Informations personnelles */}
        <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-gray-900">Vos informations</h3>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-2">
              Nom complet
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="john@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="••••••••"
            />
            <p className="text-xs text-gray-500 mt-1">Minimum 6 caractères</p>
          </div>
        </div>

        {/* Informations du laboratoire (création) */}
        {mode === 'create-lab' && (
          <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-gray-900">Informations du laboratoire</h3>

            <div>
              <label htmlFor="labName" className="block text-sm font-medium text-gray-700 mb-2">
                Nom du laboratoire *
              </label>
              <input
                id="labName"
                type="text"
                value={labName}
                onChange={(e) => setLabName(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Mon Laboratoire"
              />
            </div>

            <div>
              <label htmlFor="labDescription" className="block text-sm font-medium text-gray-700 mb-2">
                Description (optionnel)
              </label>
              <textarea
                id="labDescription"
                value={labDescription}
                onChange={(e) => setLabDescription(e.target.value)}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Description de votre laboratoire..."
              />
            </div>

            <div className="bg-blue-100 border border-blue-300 rounded p-3">
              <p className="text-sm text-blue-900">
                ✓ Un code d'invitation sera généré automatiquement<br />
                ✓ Vous pourrez le partager avec votre équipe<br />
                ✓ Vous serez administrateur du laboratoire
              </p>
            </div>
          </div>
        )}

        {/* Code d'invitation (rejoindre) */}
        {mode === 'join-lab' && (
          <div className="space-y-4 p-4 bg-green-50 rounded-lg border border-green-200">
            <h3 className="font-semibold text-gray-900">Code d'invitation</h3>

            <div>
              <label htmlFor="inviteCode" className="block text-sm font-medium text-gray-700 mb-2">
                Code d'invitation *
              </label>
              <input
                id="inviteCode"
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                required
                maxLength={8}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent font-mono text-lg tracking-widest"
                placeholder="ABCD1234"
              />
              <p className="text-xs text-gray-500 mt-1">
                Entrez le code fourni par votre administrateur (8 caractères)
              </p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {loading ? 'Inscription en cours...' : mode === 'create-lab' ? 'Créer mon laboratoire' : 'Rejoindre le laboratoire'}
        </button>
      </form>
    </div>
  )
}
