'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Package, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Profile = Database['public']['Tables']['profiles']['Row']

interface ManufacturerClaimsContentProps {
  user: User
  profile: Profile | null
  claims: any[]
}

export function ManufacturerClaimsContent({ user, profile, claims: initialClaims }: ManufacturerClaimsContentProps) {
  const router = useRouter()
  const supabase = createClient()
  const [claims, setClaims] = useState(initialClaims)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [selectedClaim, setSelectedClaim] = useState<any>(null)
  const [rejectionReason, setRejectionReason] = useState('')

  const handleApprove = async (claimId: string) => {
    setLoading(true)
    setMessage(null)

    try {
      const { data, error } = await supabase
        .rpc('approve_device_claim', { p_claim_id: claimId })

      if (error) throw error

      const result = data[0]

      if (!result.success) {
        throw new Error(result.error_message || 'Erreur lors de l\'approbation')
      }

      setMessage({
        type: 'success',
        text: 'Demande approuvée ! L\'appareil a été assigné au laboratoire.'
      })

      router.refresh()

    } catch (err: any) {
      console.error('Erreur approbation:', err)
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleReject = async () => {
    if (!selectedClaim) return

    setLoading(true)
    setMessage(null)

    try {
      const { data, error } = await supabase
        .rpc('reject_device_claim', {
          p_claim_id: selectedClaim.id,
          p_reason: rejectionReason || 'Aucune raison fournie'
        })

      if (error) throw error

      const result = data[0]

      if (!result.success) {
        throw new Error(result.error_message || 'Erreur lors du rejet')
      }

      setMessage({
        type: 'success',
        text: 'Demande rejetée.'
      })

      setShowRejectDialog(false)
      setSelectedClaim(null)
      setRejectionReason('')
      router.refresh()

    } catch (err: any) {
      console.error('Erreur rejet:', err)
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20 flex items-center gap-1"><Clock className="h-3 w-3" />En attente</Badge>
      case 'approved':
        return <Badge className="bg-green-500/10 text-green-400 border-green-500/20 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />Approuvée</Badge>
      case 'rejected':
        return <Badge className="bg-red-500/10 text-red-400 border-red-500/20 flex items-center gap-1"><XCircle className="h-3 w-3" />Rejetée</Badge>
      default:
        return null
    }
  }

  const stats = {
    total: claims.length,
    pending: claims.filter(c => c.status === 'pending').length,
    approved: claims.filter(c => c.status === 'approved').length,
    rejected: claims.filter(c => c.status === 'rejected').length,
  }

  const pendingClaims = claims.filter(c => c.status === 'pending')

  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer/claims">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Demandes d'Appareils</h1>
          <p className="text-lg text-muted-foreground">
            Gérez les demandes d'attribution d'appareils des laboratoires
          </p>
        </div>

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

        {/* Statistiques */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>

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

        {/* Demandes en attente */}
        {pendingClaims.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-yellow-400">Demandes en Attente</CardTitle>
              <CardDescription>
                Ces demandes nécessitent votre attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pendingClaims.map((claim) => (
                  <div
                    key={claim.id}
                    className="flex items-center justify-between p-4 border border-yellow-500/20 bg-yellow-500/5 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold">{claim.device?.name || claim.serial_number}</h3>
                        {getStatusBadge(claim.status)}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">N° Série:</span> {claim.serial_number}
                        </div>
                        <div>
                          <span className="font-medium">Laboratoire:</span> {claim.laboratory?.name}
                        </div>
                        <div>
                          <span className="font-medium">Demandé par:</span> {claim.requested_by_user?.full_name || claim.requested_by_user?.email}
                        </div>
                        <div>
                          <span className="font-medium">Date:</span> {new Date(claim.created_at).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Button
                        onClick={() => handleApprove(claim.id)}
                        disabled={loading}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Approuver
                      </Button>
                      <Button
                        onClick={() => {
                          setSelectedClaim(claim)
                          setShowRejectDialog(true)
                        }}
                        disabled={loading}
                        variant="destructive"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Rejeter
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Toutes les demandes */}
        <Card>
          <CardHeader>
            <CardTitle>Historique Complet</CardTitle>
            <CardDescription>
              Toutes les demandes d'appareils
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
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">N° Série:</span> {claim.serial_number}
                        </div>
                        <div>
                          <span className="font-medium">Laboratoire:</span> {claim.laboratory?.name}
                        </div>
                        <div>
                          <span className="font-medium">Demandé par:</span> {claim.requested_by_user?.full_name || claim.requested_by_user?.email}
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

        {/* Dialog de rejet */}
        <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rejeter la Demande</DialogTitle>
              <DialogDescription>
                Indiquez la raison du rejet pour le laboratoire
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="reason">Raison du rejet</Label>
                <Textarea
                  id="reason"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Ex: Appareil déjà attribué à un autre laboratoire"
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
                Annuler
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={loading}
              >
                {loading ? 'Rejet en cours...' : 'Confirmer le Rejet'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
