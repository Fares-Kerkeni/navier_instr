'use client'

import { useState, useEffect } from 'react'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Package, Users, Clock, AlertTriangle, CheckCircle2, XCircle, Building2, LogOut, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'

// Import dynamique de la carte pour éviter les erreurs SSR
const ManufacturerLaboratoryMap = dynamic(
  () => import('./manufacturer-laboratory-map').then(mod => mod.ManufacturerLaboratoryMap),
  { ssr: false }
)

type Profile = Database['public']['Tables']['profiles']['Row']
type Laboratory = Database['public']['Tables']['laboratories']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: { id: string; name: string } | null
}
type UserLaboratory = Database['public']['Tables']['user_laboratories']['Row'] & {
  user?: {
    id: string
    full_name: string | null
    email: string
    avatar_url: string | null
  } | null
}

interface ManufacturerTempAccessContentProps {
  user: User
  profile: Profile | null
  sessionId: string
  sessionExpiresAt: string
  timeRemainingMinutes: number
  laboratory: Laboratory | null
  devices: Device[]
  members: UserLaboratory[]
}

export function ManufacturerTempAccessContent({
  user,
  profile,
  sessionId,
  sessionExpiresAt,
  timeRemainingMinutes: initialTimeRemaining,
  laboratory,
  devices,
  members
}: ManufacturerTempAccessContentProps) {
  const router = useRouter()
  const [timeRemaining, setTimeRemaining] = useState(initialTimeRemaining)

  const handleExitSession = () => {
    router.push('/dashboard/manufacturer/access')
  }

  // Mettre à jour le temps restant chaque minute
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date()
      const expires = new Date(sessionExpiresAt)
      const diff = expires.getTime() - now.getTime()
      const minutes = Math.floor(diff / 1000 / 60)

      if (minutes <= 0) {
        window.location.href = '/dashboard/manufacturer/access?error=session_expired'
      } else {
        setTimeRemaining(minutes)
      }
    }, 60000) // Chaque minute

    return () => clearInterval(interval)
  }, [sessionExpiresAt])

  const deviceStats = {
    total: devices.length,
    active: devices.filter(d => d.status === 'active').length,
    offline: devices.filter(d => d.status === 'offline').length,
    maintenance: devices.filter(d => d.status === 'maintenance').length,
    error: devices.filter(d => d.status === 'error').length
  }

  const memberStats = {
    total: members.length,
    admins: members.filter(m => m.is_admin).length,
    regular: members.filter(m => !m.is_admin).length
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer/access">
      <div className="flex flex-col gap-6 p-8">
        {/* Header avec alerte de session temporaire */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">Accès Temporaire</h1>
              <p className="text-lg text-muted-foreground">
                Laboratoire : {laboratory?.name || 'Chargement...'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                onClick={handleExitSession}
                className="gap-2"
              >
                <LogOut className="h-4 w-4" />
                Quitter la session
              </Button>
              <Building2 className="h-8 w-8 text-blue-400" />
            </div>
          </div>

          {/* Alerte de temps restant */}
          <Alert className={`${
            timeRemaining <= 5
              ? 'bg-red-500/10 border-red-500/20'
              : timeRemaining <= 15
              ? 'bg-yellow-500/10 border-yellow-500/20'
              : 'bg-blue-500/10 border-blue-500/20'
          }`}>
            <Clock className={`h-4 w-4 ${
              timeRemaining <= 5
                ? 'text-red-400'
                : timeRemaining <= 15
                ? 'text-yellow-400'
                : 'text-blue-400'
            }`} />
            <AlertDescription className="flex items-center justify-between">
              <span>
                Temps restant : <strong>{timeRemaining} minutes</strong>
                {timeRemaining <= 5 && ' - La session va bientôt expirer !'}
              </span>
              <span className="text-xs text-muted-foreground">
                Expire à {new Date(sessionExpiresAt).toLocaleTimeString('fr-FR')}
              </span>
            </AlertDescription>
          </Alert>

          <Alert className="bg-blue-500/10 border-blue-500/20">
            <AlertTriangle className="h-4 w-4 text-blue-400" />
            <AlertDescription>
              Vous avez un accès temporaire en lecture seule à ce laboratoire. Vous pouvez voir toutes les informations mais ne pouvez pas effectuer de modifications. Vous pouvez quitter et revenir à cette session tant qu'elle n'a pas expiré.
            </AlertDescription>
          </Alert>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Appareils</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deviceStats.total}</div>
              <p className="text-xs text-muted-foreground">
                Appareils enregistrés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Actifs</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">{deviceStats.active}</div>
              <p className="text-xs text-muted-foreground">
                {deviceStats.total > 0 ? `${Math.round((deviceStats.active / deviceStats.total) * 100)}% de la flotte` : 'Aucun'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Hors ligne</CardTitle>
              <XCircle className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deviceStats.offline}</div>
              <p className="text-xs text-muted-foreground">
                Non connectés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Membres</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{memberStats.total}</div>
              <p className="text-xs text-muted-foreground">
                {memberStats.admins} admin{memberStats.admins > 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Liste des appareils */}
        <Card>
          <CardHeader>
            <CardTitle>Appareils du Laboratoire</CardTitle>
            <CardDescription>
              Liste complète des appareils enregistrés dans ce laboratoire
            </CardDescription>
          </CardHeader>
          <CardContent>
            {devices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Aucun appareil enregistré</p>
              </div>
            ) : (
              <div className="space-y-3">
                {devices.map((device) => (
                  <div
                    key={device.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-accent transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold">{device.name}</h3>
                        <Badge variant={
                          device.status === 'active' ? 'default' :
                          device.status === 'error' ? 'destructive' :
                          'secondary'
                        }>
                          {device.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">N° Série:</span> {device.serial_number}
                        </div>
                        <div>
                          <span className="font-medium">Modèle:</span> {device.model || 'N/A'}
                        </div>
                        <div>
                          <span className="font-medium">Firmware:</span> {device.firmware_version || 'N/A'}
                        </div>
                        {device.last_seen && (
                          <div>
                            <span className="font-medium">Dernière connexion:</span>{' '}
                            {new Date(device.last_seen).toLocaleDateString('fr-FR')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Liste des membres */}
        <Card>
          <CardHeader>
            <CardTitle>Membres du Laboratoire</CardTitle>
            <CardDescription>
              Utilisateurs ayant accès à ce laboratoire
            </CardDescription>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Aucun membre</p>
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <div
                    key={member.user_id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                        {member.user?.full_name?.charAt(0).toUpperCase() || member.user?.email.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold">{member.user?.full_name || 'Sans nom'}</div>
                        <div className="text-sm text-muted-foreground">{member.user?.email}</div>
                      </div>
                    </div>
                    {member.is_admin && (
                      <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                        Administrateur
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Carte de localisation du laboratoire */}
        {laboratory?.latitude && laboratory?.longitude && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Localisation du Laboratoire
              </CardTitle>
              <CardDescription>
                Position géographique du laboratoire
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ManufacturerLaboratoryMap laboratory={laboratory} />
            </CardContent>
          </Card>
        )}

        {/* Informations du laboratoire */}
        <Card>
          <CardHeader>
            <CardTitle>Informations du Laboratoire</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium">Nom :</span>
                <p className="text-muted-foreground">{laboratory?.name}</p>
              </div>
              {laboratory?.description && (
                <div>
                  <span className="text-sm font-medium">Description :</span>
                  <p className="text-muted-foreground">{laboratory.description}</p>
                </div>
              )}
              {laboratory?.contact_email && (
                <div>
                  <span className="text-sm font-medium">Email de contact :</span>
                  <p className="text-muted-foreground">{laboratory.contact_email}</p>
                </div>
              )}
              {laboratory?.contact_phone && (
                <div>
                  <span className="text-sm font-medium">Téléphone :</span>
                  <p className="text-muted-foreground">{laboratory.contact_phone}</p>
                </div>
              )}
              {laboratory?.address && (
                <div>
                  <span className="text-sm font-medium">Adresse :</span>
                  <p className="text-muted-foreground">{laboratory.address}</p>
                </div>
              )}
              {laboratory?.latitude && laboratory?.longitude && (
                <div>
                  <span className="text-sm font-medium">Coordonnées GPS :</span>
                  <p className="text-muted-foreground">
                    {laboratory.latitude.toFixed(6)}, {laboratory.longitude.toFixed(6)}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
