'use client'

import { useState, useEffect } from 'react'
import { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Key, Clock, Copy, Check, Trash2, UserCheck, AlertTriangle, Plus } from 'lucide-react'

interface LabManufacturerAccessProps {
  user: User
  laboratoryId: string
}

interface AccessCode {
  id: string
  code: string
  expires_at: string
  used_by: string | null
  used_at: string | null
  revoked: boolean
  revoked_at: string | null
  created_at: string
}

interface ActiveSession {
  id: string
  manufacturer_user_id: string
  started_at: string
  expires_at: string
  last_activity: string
  is_active: boolean
  manufacturer: {
    full_name: string | null
    email: string
  } | null
}

export function LabManufacturerAccess({ user, laboratoryId }: LabManufacturerAccessProps) {
  const [accessCodes, setAccessCodes] = useState<AccessCode[]>([])
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const supabase = createClient()

  // Charger les codes et sessions
  const loadData = async () => {
    try {
      // Charger les codes d'accès
      const { data: codes, error: codesError } = await supabase
        .from('manufacturer_access_codes')
        .select('*')
        .eq('laboratory_id', laboratoryId)
        .order('created_at', { ascending: false })

      if (codesError) throw codesError
      setAccessCodes(codes || [])

      // Charger les sessions actives
      const { data: sessions, error: sessionsError } = await supabase
        .from('manufacturer_temp_sessions')
        .select(`
          *,
          manufacturer:profiles!manufacturer_user_id(full_name, email)
        `)
        .eq('laboratory_id', laboratoryId)
        .eq('is_active', true)
        .order('started_at', { ascending: false })

      if (sessionsError) throw sessionsError
      setActiveSessions(sessions || [])
    } catch (err: any) {
      console.error('Erreur chargement:', err)
    }
  }

  useEffect(() => {
    loadData()
    // Recharger toutes les 30 secondes
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [laboratoryId])

  const handleGenerateCode = async () => {
    setGenerating(true)
    setMessage(null)

    try {
      const { data, error } = await supabase
        .rpc('generate_manufacturer_access_code', {
          p_laboratory_id: laboratoryId,
          p_duration_minutes: 30
        })

      if (error) throw error

      const result = data[0]
      setMessage({
        type: 'success',
        text: `Code généré : ${result.code} - Valide jusqu'à ${new Date(result.expires_at).toLocaleTimeString('fr-FR')}`
      })

      await loadData()
    } catch (err: any) {
      console.error('Erreur génération code:', err)
      setMessage({ type: 'error', text: err.message || 'Erreur lors de la génération du code' })
    } finally {
      setGenerating(false)
    }
  }

  const handleCopyCode = async (code: string) => {
    await navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  const handleRevokeCode = async (codeId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir révoquer ce code ? Toutes les sessions actives seront terminées.')) {
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const { data, error } = await supabase
        .rpc('revoke_manufacturer_access_code', { p_code_id: codeId })

      if (error) throw error

      setMessage({ type: 'success', text: 'Code révoqué avec succès' })
      await loadData()
    } catch (err: any) {
      console.error('Erreur révocation:', err)
      setMessage({ type: 'error', text: err.message || 'Erreur lors de la révocation' })
    } finally {
      setLoading(false)
    }
  }

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date()
    const expires = new Date(expiresAt)
    const diff = expires.getTime() - now.getTime()
    const minutes = Math.floor(diff / 1000 / 60)

    if (minutes <= 0) return { text: 'Expiré', color: 'text-red-400' }
    if (minutes <= 5) return { text: `${minutes} min`, color: 'text-red-400' }
    if (minutes <= 15) return { text: `${minutes} min`, color: 'text-yellow-400' }
    return { text: `${minutes} min`, color: 'text-green-400' }
  }

  const activeCodesCount = accessCodes.filter(c => !c.revoked && new Date(c.expires_at) > new Date()).length

  return (
    <div className="space-y-6">
      {/* Info */}
      <Card className="bg-blue-500/10 border-blue-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-blue-400" />
            Codes d'Accès Temporaires
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p>• Générez un code à 8 caractères pour donner un accès temporaire à un constructeur</p>
          <p>• Le code est valide pendant <strong className="text-blue-400">30 minutes</strong></p>
          <p>• Le constructeur aura accès en <strong className="text-blue-400">lecture seule</strong> à votre laboratoire</p>
          <p>• Vous pouvez révoquer un accès à tout moment</p>
        </CardContent>
      </Card>

      {message && (
        <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      {/* Bouton génération */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-muted-foreground" />
            Générer un Code
          </CardTitle>
          <CardDescription>
            Créez un nouveau code d'accès temporaire pour un constructeur
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleGenerateCode}
            disabled={generating}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            {generating ? 'Génération...' : 'Générer un Nouveau Code'}
          </Button>
        </CardContent>
      </Card>

      {/* Sessions actives */}
      {activeSessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-green-400" />
              Sessions Actives ({activeSessions.length})
            </CardTitle>
            <CardDescription>
              Constructeurs actuellement connectés à votre laboratoire
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {activeSessions.map((session) => {
                const timeRemaining = getTimeRemaining(session.expires_at)
                return (
                  <div
                    key={session.id}
                    className="flex items-center justify-between p-4 border border-green-500/20 rounded-lg bg-green-500/5"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="h-10 w-10 rounded-full bg-green-600 flex items-center justify-center text-white font-semibold">
                          {session.manufacturer?.full_name?.charAt(0).toUpperCase() ||
                           session.manufacturer?.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-semibold">
                            {session.manufacturer?.full_name || 'Constructeur'}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {session.manufacturer?.email}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Connecté depuis :</span>{' '}
                          {new Date(session.started_at).toLocaleTimeString('fr-FR')}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Dernière activité :</span>{' '}
                          {new Date(session.last_activity).toLocaleTimeString('fr-FR')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className={`font-semibold ${timeRemaining.color}`}>
                          {timeRemaining.text}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Expire à {new Date(session.expires_at).toLocaleTimeString('fr-FR')}
                        </div>
                      </div>
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Liste des codes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            Codes Générés ({activeCodesCount} actifs)
          </CardTitle>
          <CardDescription>
            Historique de tous les codes d'accès générés
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accessCodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Key className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Aucun code généré</p>
            </div>
          ) : (
            <div className="space-y-3">
              {accessCodes.map((code) => {
                const isExpired = new Date(code.expires_at) < new Date()
                const isActive = !code.revoked && !isExpired
                const timeRemaining = getTimeRemaining(code.expires_at)

                return (
                  <div
                    key={code.id}
                    className={`flex items-center justify-between p-4 border rounded-lg ${
                      isActive
                        ? 'border-blue-500/20 bg-blue-500/5'
                        : 'border-border'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="font-mono text-xl font-bold tracking-wider">
                          {code.code}
                        </div>
                        <Badge variant={
                          code.revoked ? 'destructive' :
                          isExpired ? 'secondary' :
                          'default'
                        }>
                          {code.revoked ? 'Révoqué' : isExpired ? 'Expiré' : 'Actif'}
                        </Badge>
                        {code.used_by && (
                          <Badge className="bg-green-500/10 text-green-400 border-green-500/20">
                            Utilisé
                          </Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">Créé :</span>{' '}
                          {new Date(code.created_at).toLocaleString('fr-FR')}
                        </div>
                        <div>
                          <span className="font-medium">Expire :</span>{' '}
                          {new Date(code.expires_at).toLocaleString('fr-FR')}
                        </div>
                        {code.used_at && (
                          <div>
                            <span className="font-medium">Utilisé :</span>{' '}
                            {new Date(code.used_at).toLocaleString('fr-FR')}
                          </div>
                        )}
                        {code.revoked_at && (
                          <div>
                            <span className="font-medium">Révoqué :</span>{' '}
                            {new Date(code.revoked_at).toLocaleString('fr-FR')}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isActive && (
                        <>
                          <div className="text-right mr-2">
                            <div className={`text-sm font-semibold ${timeRemaining.color}`}>
                              {timeRemaining.text}
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCopyCode(code.code)}
                          >
                            {copiedCode === code.code ? (
                              <Check className="h-4 w-4 text-green-400" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRevokeCode(code.id)}
                            disabled={loading}
                          >
                            <Trash2 className="h-4 w-4 text-red-400" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
