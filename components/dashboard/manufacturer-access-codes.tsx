'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Info, Key, Clock } from 'lucide-react'

interface ManufacturerAccessCodesProps {
  user: User
}

export function ManufacturerAccessCodes({ user }: ManufacturerAccessCodesProps) {
  const [accessCode, setAccessCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleUseAccessCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      // Utiliser la fonction RPC pour vérifier et utiliser le code
      const { data, error } = await supabase
        .rpc('use_manufacturer_access_code', {
          p_code: accessCode.toUpperCase()
        })

      if (error) throw error

      const result = data[0]

      if (!result.success) {
        throw new Error(result.error_message || 'Code invalide')
      }

      setMessage({
        type: 'success',
        text: `Accès accordé au laboratoire "${result.laboratory_name}". Redirection...`
      })

      // Rediriger vers l'interface temporaire du laboratoire après 2 secondes
      setTimeout(() => {
        router.push(`/dashboard/manufacturer/temp-access/${result.session_id}`)
      }, 2000)

    } catch (err: any) {
      console.error('Erreur utilisation code:', err)
      setMessage({ type: 'error', text: err.message || 'Code d\'accès invalide' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <Card className="bg-blue-500/10 border-blue-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-400" />
            Informations
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p>• Un administrateur de laboratoire peut vous fournir un code d'accès temporaire</p>
          <p>• Ce code vous donne accès à l'interface du laboratoire pendant <strong className="text-blue-400">30 minutes</strong></p>
          <p>• Vous pourrez voir les mêmes informations qu'un utilisateur normal du laboratoire</p>
          <p>• Après expiration, l'accès sera automatiquement révoqué</p>
        </CardContent>
      </Card>

      {message && (
        <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      {/* Formulaire de code d'accès */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-muted-foreground" />
            Utiliser un Code d'Accès
          </CardTitle>
          <CardDescription>
            Entrez le code fourni par l'administrateur du laboratoire
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUseAccessCode} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="accessCode">Code d'Accès (8 caractères)</Label>
              <Input
                id="accessCode"
                type="text"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                required
                maxLength={8}
                placeholder="ABCD1234"
                className="font-mono text-2xl tracking-widest text-center"
              />
              <p className="text-xs text-muted-foreground text-center">
                Le code est composé de 8 lettres majuscules et/ou chiffres
              </p>
            </div>

            <Button
              type="submit"
              disabled={loading || accessCode.length !== 8}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {loading ? 'Vérification en cours...' : 'Accéder au Laboratoire'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Section historique */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            Accès Récents
          </CardTitle>
          <CardDescription>
            Historique de vos accès temporaires aux laboratoires
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12">
            <Clock className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-sm">
              Aucun accès récent
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
