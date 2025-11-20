'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Package, Send, AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Profile = Database['public']['Tables']['profiles']['Row']

interface UserLab {
  laboratory_id: string
  is_admin: boolean
  laboratory: {
    id: string
    name: string
  }
}

interface RequestDeviceContentProps {
  user: User
  profile: Profile | null
  userLabs: UserLab[]
  pendingClaims: any[]
}

export function RequestDeviceContent({ user, profile, userLabs, pendingClaims: initialClaims }: RequestDeviceContentProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [claims, setClaims] = useState(initialClaims)

  const [serialNumber, setSerialNumber] = useState('')
  const [selectedLabId, setSelectedLabId] = useState(userLabs.length === 1 ? userLabs[0].laboratory_id : '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      if (!serialNumber || !selectedLabId) {
        throw new Error('Veuillez remplir tous les champs')
      }

      const { data, error } = await supabase
        .rpc('request_device_claim', {
          p_serial_number: serialNumber.toUpperCase(),
          p_laboratory_id: selectedLabId
        })

      if (error) throw error

      const result = data[0]

      if (!result.success) {
        throw new Error(result.error_message || 'Erreur lors de la demande')
      }

      setMessage({
        type: 'success',
        text: 'Demande envoyée avec succès ! Le constructeur doit maintenant valider votre demande.'
      })

      setSerialNumber('')
      router.refresh()

    } catch (err: any) {
      console.error('Erreur demande appareil:', err)
      setMessage({ type: 'error', text: err.message || 'Erreur lors de la demande' })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20"><Clock className="h-3 w-3 mr-1" />En attente</Badge>
      case 'approved':
        return <Badge className="bg-green-500/10 text-green-400 border-green-500/20"><CheckCircle2 className="h-3 w-3 mr-1" />Approuvée</Badge>
      case 'rejected':
        return <Badge className="bg-red-500/10 text-red-400 border-red-500/20"><XCircle className="h-3 w-3 mr-1" />Rejetée</Badge>
      default:
        return null
    }
  }

  const stats = {
    pending: claims.filter(c => c.status === 'pending').length,
    approved: claims.filter(c => c.status === 'approved').length,
    rejected: claims.filter(c => c.status === 'rejected').length,
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="devices">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Demander un Appareil</h1>
            <p className="text-lg text-muted-foreground">
              Entrez le numéro de série pour demander l'attribution d'un appareil
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Package className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        {/* Formulaire */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Nouvelle Demande
            </CardTitle>
            <CardDescription>
              Le constructeur recevra votre demande et pourra l'approuver pour assigner l'appareil à votre laboratoire
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {message && (
                <Alert className={message.type === 'success' ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}>
                  {message.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-green-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-400" />
                  )}
                  <AlertDescription className={message.type === 'success' ? 'text-green-400' : 'text-red-400'}>
                    {message.text}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="laboratory" className="text-sm font-medium">
                  Laboratoire <span className="text-red-400">*</span>
                </Label>
                <Select value={selectedLabId} onValueChange={setSelectedLabId} required>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Sélectionnez un laboratoire" />
                  </SelectTrigger>
                  <SelectContent>
                    {userLabs.map((lab) => (
                      <SelectItem key={lab.laboratory_id} value={lab.laboratory_id}>
                        {lab.laboratory.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="serial_number" className="text-sm font-medium">
                  Numéro de Série <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="serial_number"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="Ex: SN123456789"
                  required
                  className="bg-background uppercase"
                />
                <p className="text-xs text-muted-foreground">
                  Le numéro de série unique de l'appareil fourni par le constructeur
                </p>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Envoyer la demande
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Statistiques */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En attente</CardTitle>
              <Clock className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-400">{stats.pending}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approuvées</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">{stats.approved}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejetées</CardTitle>
              <XCircle className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.rejected}</div>
            </CardContent>
          </Card>
        </div>

        {/* Liste des demandes */}
        <Card>
          <CardHeader>
            <CardTitle>Historique des Demandes</CardTitle>
            <CardDescription>
              Toutes vos demandes d'appareils
            </CardDescription>
          </CardHeader>
          <CardContent>
            {claims.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Aucune demande</p>
              </div>
            ) : (
              <div className="space-y-3">
                {claims.map((claim) => (
                  <div
                    key={claim.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold">{claim.device?.name || claim.serial_number}</h3>
                        {getStatusBadge(claim.status)}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">N° Série:</span> {claim.serial_number}
                        </div>
                        <div>
                          <span className="font-medium">Laboratoire:</span> {claim.laboratory?.name}
                        </div>
                        <div>
                          <span className="font-medium">Date:</span> {new Date(claim.created_at).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                      {claim.rejection_reason && (
                        <div className="mt-2 text-sm text-red-400">
                          <span className="font-medium">Raison du rejet:</span> {claim.rejection_reason}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
