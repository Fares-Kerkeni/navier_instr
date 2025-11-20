import { LoginForm } from '@/components/auth/login-form'
import { Activity } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white">
              Cloud Code
            </h1>
          </div>
          <p className="text-gray-400 text-sm">Plateforme IoT pour laboratoires</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
