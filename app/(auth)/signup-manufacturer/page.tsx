import { ManufacturerSignupForm } from '@/components/auth/manufacturer-signup-form'

export default function ManufacturerSignupPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Cloud Code</h1>
          <p className="text-gray-600 dark:text-gray-400">Inscription Constructeur</p>
        </div>
        <ManufacturerSignupForm />
      </div>
    </div>
  )
}
