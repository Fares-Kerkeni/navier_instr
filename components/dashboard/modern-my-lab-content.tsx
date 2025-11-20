'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { LabManufacturerAccess } from './lab-manufacturer-access'
import { FlaskConical, Users, Package, TrendingUp, UserPlus, Settings, Mail, Copy, Trash2, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { createClient } from '@/lib/supabase/client'

type Profile = Database['public']['Tables']['profiles']['Row']

interface ModernMyLabContentProps {
  user: User
  profile: Profile | null
  laboratory: any
  members: any[]
  inviteCodes: any[]
  isAdmin: boolean
}

export function ModernMyLabContent({
  user,
  profile,
  laboratory: initialLaboratory,
  members: initialMembers,
  inviteCodes: initialInviteCodes,
  isAdmin
}: ModernMyLabContentProps) {
  const router = useRouter()
  const supabase = createClient()

  const [laboratory, setLaboratory] = useState(initialLaboratory)
  const [members, setMembers] = useState(initialMembers)
  const [inviteCodes, setInviteCodes] = useState(initialInviteCodes)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  const handleGenerateCode = async () => {
    if (!laboratory?.id) return

    setLoading(true)
    setMessage(null)

    try {
      // Générer un code aléatoire
      const code = Math.random().toString(36).substring(2, 10).toUpperCase()

      // Date d'expiration : 7 jours
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      const { data, error } = await supabase
        .from('laboratory_invites')
        .insert({
          laboratory_id: laboratory.id,
          code: code,
          expires_at: expiresAt.toISOString(),
          created_by: user.id
        })
        .select()
        .single()

      if (error) throw error

      setInviteCodes([data, ...inviteCodes])
      setMessage({ type: 'success', text: 'Code d\'invitation généré avec succès !' })
      router.refresh()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erreur lors de la génération du code' })
    } finally {
      setLoading(false)
    }
  }

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      setTimeout(() => setCopiedCode(null), 2000)
    } catch (err) {
      setMessage({ type: 'error', text: 'Erreur lors de la copie du code' })
    }
  }

  const handleDeleteCode = async (codeId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce code d\'invitation ?')) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('laboratory_invites')
        .delete()
        .eq('id', codeId)

      if (error) throw error

      setInviteCodes(inviteCodes.filter(c => c.id !== codeId))
      setMessage({ type: 'success', text: 'Code supprimé avec succès' })
      router.refresh()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erreur lors de la suppression' })
    } finally {
      setLoading(false)
    }
  }

  if (!laboratory) {
    return (
      <DashboardLayout user={user} profile={profile} currentPage="my-lab">
        <div className="flex flex-col items-center justify-center min-h-[80vh] p-8">
          <FlaskConical className="h-16 w-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Aucun Laboratoire</h2>
          <p className="text-muted-foreground mb-6">
            Vous n'êtes pas encore membre d'un laboratoire
          </p>
          <Button>
            Rejoindre un laboratoire
          </Button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="my-lab">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
                <FlaskConical className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold tracking-tight">
                  {laboratory?.name || 'Mon Laboratoire'}
                </h1>
                <p className="text-lg text-muted-foreground">
                  {laboratory?.description || 'Gestion de votre laboratoire'}
                </p>
              </div>
            </div>
          </div>
          {isAdmin && (
            <Button onClick={() => router.push('/dashboard/my-lab/settings')}>
              <Settings className="mr-2 h-4 w-4" />
              Paramètres
            </Button>
          )}
        </div>

        {message && (
          <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        {/* KPIs Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Membres</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{members?.length || 0}</div>
              <p className="text-xs text-muted-foreground">
                Membres actifs
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Appareils</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                Aucun appareil
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Activité</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">-</div>
              <p className="text-xs text-muted-foreground">
                Aucune donnée
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Invitations</CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inviteCodes?.length || 0}</div>
              <p className="text-xs text-muted-foreground">
                Codes actifs
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Members List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Membres de l'équipe</CardTitle>
                <CardDescription>
                  Gérez les membres de votre laboratoire
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {members && members.length > 0 ? (
              <div className="space-y-4">
                {members.map((member) => (
                  <div
                    key={member.user_id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-blue-600 text-white font-semibold">
                          {member.profile?.full_name?.[0] || member.profile?.email?.[0]?.toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{member.profile?.full_name || member.profile?.email || 'Utilisateur'}</p>
                          <Badge variant={member.is_admin ? 'default' : 'secondary'} className={member.is_admin ? 'bg-blue-600' : ''}>
                            {member.is_admin ? 'Administrateur' : 'Membre'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{member.profile?.email}</p>
                      </div>
                    </div>
                    {isAdmin && !member.is_admin && (
                      <Button variant="ghost" size="sm">
                        Gérer
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Aucun membre</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lab Info */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Informations du Laboratoire</CardTitle>
              <CardDescription>
                Détails et configuration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Nom</span>
                <span className="font-medium">{laboratory?.name}</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Description</span>
                <span className="font-medium">{laboratory?.description || '-'}</span>
              </div>
            </CardContent>
          </Card>

          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Codes d'Invitation</CardTitle>
                <CardDescription>
                  Générez des codes pour inviter de nouveaux membres
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {inviteCodes && inviteCodes.length > 0 ? (
                  inviteCodes.map((code: any) => (
                    <div key={code.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-mono font-medium text-blue-500">{code.code}</p>
                        <p className="text-xs text-muted-foreground">
                          Expire le {new Date(code.expires_at).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyCode(code.code)}
                          disabled={loading}
                        >
                          {copiedCode === code.code ? (
                            <><Check className="h-4 w-4 mr-1" /> Copié</>
                          ) : (
                            <><Copy className="h-4 w-4 mr-1" /> Copier</>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCode(code.id)}
                          disabled={loading}
                          className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Mail className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Aucun code d'invitation actif</p>
                  </div>
                )}
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={handleGenerateCode}
                  disabled={loading}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  {loading ? 'Génération...' : 'Générer un nouveau code'}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Manufacturer Access Section */}
        {isAdmin && (
          <div>
            <h2 className="text-2xl font-bold tracking-tight mb-4">Accès Constructeurs</h2>
            <LabManufacturerAccess user={user} laboratoryId={laboratory?.id} />
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
