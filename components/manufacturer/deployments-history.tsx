'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Loader2, RefreshCw } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import {
  DEPLOYMENT_STATUS_NAMES,
  DEPLOYMENT_STATUS_COLORS,
  DEPLOYMENT_STATUS_ICONS,
} from '@/lib/types/config.types'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface DeploymentsHistoryProps {
  manufacturerId: string
}

export function DeploymentsHistory({ manufacturerId }: DeploymentsHistoryProps) {
  const [deployments, setDeployments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [retrying, setRetrying] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadDeployments()

    // Recharger toutes les 10 secondes
    const interval = setInterval(loadDeployments, 10000)
    return () => clearInterval(interval)
  }, [manufacturerId])

  const loadDeployments = async () => {
    try {
      const response = await fetch('/api/config/deploy')
      const result = await response.json()

      if (result.success) {
        setDeployments(result.data)
      }
    } catch (error) {
      console.error('Error loading deployments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRetryPending = async (deviceId: string) => {
    setRetrying(deviceId)
    try {
      const response = await fetch('/api/config/retry-pending', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ device_id: deviceId }),
      })

      const result = await response.json()

      if (response.ok) {
        toast({
          title: 'Déploiements renvoyés',
          description: result.message,
        })
        loadDeployments()
      } else {
        throw new Error(result.error)
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Impossible de renvoyer les déploiements',
        variant: 'destructive',
      })
    } finally {
      setRetrying(null)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Chargement des déploiements...</p>
        </CardContent>
      </Card>
    )
  }

  if (deployments.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          Aucun déploiement enregistré
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Déploiements récents ({deployments.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Appareil</TableHead>
              <TableHead>Configuration</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Déployé par</TableHead>
              <TableHead>Date création</TableHead>
              <TableHead>Dernière MAJ</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deployments.map((deployment) => (
              <TableRow key={deployment.id}>
                <TableCell>
                  <div>
                    <div className="font-medium">{deployment.device?.name || '—'}</div>
                    <div className="text-sm text-muted-foreground">
                      {deployment.device?.serial_number || '—'}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-mono text-sm">
                      v{deployment.config_version?.version || '—'}
                    </div>
                    {deployment.config_version?.version_name && (
                      <div className="text-xs text-muted-foreground">
                        {deployment.config_version.version_name}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={DEPLOYMENT_STATUS_COLORS[deployment.status] || ''}
                  >
                    {DEPLOYMENT_STATUS_ICONS[deployment.status]}{' '}
                    {DEPLOYMENT_STATUS_NAMES[deployment.status] || deployment.status}
                  </Badge>
                  {deployment.error_message && (
                    <div className="text-xs text-red-600 mt-1">
                      {deployment.error_message}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    {deployment.deployer?.full_name || deployment.deployer?.email || '—'}
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {format(new Date(deployment.created_at), 'dd/MM/yyyy HH:mm', { locale: fr })}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {format(new Date(deployment.updated_at), 'dd/MM/yyyy HH:mm', { locale: fr })}
                </TableCell>
                <TableCell>
                  {deployment.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRetryPending(deployment.device_id)}
                      disabled={retrying === deployment.device_id}
                    >
                      {retrying === deployment.device_id ? (
                        <>
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          Envoi...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-3 w-3 mr-1" />
                          Renvoyer
                        </>
                      )}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
