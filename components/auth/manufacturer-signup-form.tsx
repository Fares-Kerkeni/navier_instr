'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function ManufacturerSignupForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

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
            role: 'manufacturer'
          }
        }
      })

      if (authError) throw authError
      if (!authData.user) throw new Error('Erreur lors de la création de l\'utilisateur')

      // 2. Mettre à jour le profil avec le rôle manufacturer
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          role: 'manufacturer'
        })
        .eq('id', authData.user.id)

      if (profileError) console.error('Erreur profil:', profileError)

      // 3. Créer l'entrée manufacturer (optionnel, pour info supplémentaire)
      const { error: manufacturerError } = await supabase
        .from('manufacturers')
        .insert({
          id: authData.user.id,
          name: companyName || fullName,
          contact_email: email
        })

      if (manufacturerError) console.error('Erreur manufacturer:', manufacturerError)

      setSuccess(true)

      // Rediriger vers le dashboard après 2 secondes
      setTimeout(() => {
        router.push('/dashboard/manufacturer')
        router.refresh()
      }, 2000)

    } catch (err: any) {
      console.error('Erreur inscription:', err)
      setError(err.message || 'Erreur lors de l\'inscription')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8">
        <div className="text-center">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Inscription Réussie!
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Redirection vers votre interface constructeur...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">🏭 Créer un Compte Constructeur</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          Gérez votre parc d'appareils et assignez-les aux laboratoires
        </p>
      </div>

      <form onSubmit={handleSignup} className="space-y-6">
        {error && (
          <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-100 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Nom Complet *
          </label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="John Doe"
          />
        </div>

        <div>
          <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Nom de la Société
          </label>
          <input
            id="companyName"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="AirTech Industries"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Email *
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="john@airtech.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Mot de passe *
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="••••••••"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Minimum 6 caractères</p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
          <p className="text-sm text-blue-900 dark:text-blue-100 font-medium mb-2">En tant que Constructeur, vous pourrez:</p>
          <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <li>✓ Ajouter des appareils à votre parc</li>
            <li>✓ Assigner des appareils aux laboratoires</li>
            <li>✓ Gérer les configurations des appareils</li>
            <li>✓ Suivre le statut de vos appareils</li>
          </ul>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {loading ? 'Création du compte...' : 'Créer mon Compte Constructeur'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Déjà un compte ?{' '}
          <a href="/login" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
            Se connecter
          </a>
        </p>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          Utilisateur laboratoire ?{' '}
          <a href="/signup" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
            Inscription Laboratoire
          </a>
        </p>
      </div>
    </div>
  )
}
