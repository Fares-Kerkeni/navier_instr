import { SignupForm } from '@/components/auth/signup-form'
import { Activity } from 'lucide-react'
import Link from 'next/link'

export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <div className="w-full max-w-2xl p-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white">
              Cloud Code
            </h1>
          </div>
          <p className="text-gray-400 text-sm">Créez votre compte</p>
        </div>
        <SignupForm />
        <div className="text-center mt-6">
          <p className="text-sm text-gray-400">
            Vous avez déjà un compte ?{' '}
            <Link href="/login" className="text-blue-500 hover:text-blue-400 font-medium">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
