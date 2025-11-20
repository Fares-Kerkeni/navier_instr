'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Download, Upload, Calendar, FileCheck, Package, Send } from 'lucide-react'
import { UploadConfigDialog } from './upload-config-dialog'
import { DeployConfigDialog } from './deploy-config-dialog'
import { formatFileSize, DEPLOYMENT_STATUS_COLORS } from '@/lib/types/config.types'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { useToast } from '@/components/ui/use-toast'

interface ModelConfigListProps {
  model: any
  manufacturerId: string
  onRefresh: () => void
}

export function ModelConfigList({ model, manufacturerId, onRefresh }: ModelConfigListProps) {
  const [configs, setConfigs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadConfigs()
  }, [model.id])

  const loadConfigs = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('device_config_versions')
        .select('*')
        .eq('model_id', model.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setConfigs(data || [])
    } catch (error: any) {
      console.error('Error loading configs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (configId: string) => {
    try {
      const response = await fetch(`/api/config/download/${configId}`)
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors du téléchargement')
      }

      // Ouvrir l'URL signée dans un nouvel onglet pour télécharger
      window.open(result.data.url, '_blank')

      toast({
        title: 'Téléchargement démarré',
        description: `Fichier: ${result.data.file_name}`,
      })
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Erreur lors du téléchargement',
        variant: 'destructive',
      })
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              {model.model_name}
            </CardTitle>
            <CardDescription>
              {model.description || 'Aucune description'}
              {model.hardware_version && (
                <span className="ml-2 text-xs">• HW: {model.hardware_version}</span>
              )}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <DeployConfigDialog
              modelId={model.id}
              manufacturerId={manufacturerId}
              onSuccess={onRefresh}
            />
            <UploadConfigDialog
              modelId={model.id}
              manufacturerId={manufacturerId}
              modelName={model.model_name}
              onSuccess={() => {
                loadConfigs()
                onRefresh()
              }}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="py-8 text-center text-muted-foreground">
            Chargement...
          </div>
        ) : configs.length === 0 ? (
          <div className="py-8 text-center">
            <FileCheck className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="text-muted-foreground mb-4">
              Aucune configuration pour ce modèle
            </p>
            <UploadConfigDialog
              modelId={model.id}
              manufacturerId={manufacturerId}
              modelName={model.model_name}
              onSuccess={() => {
                loadConfigs()
                onRefresh()
              }}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version</TableHead>
                <TableHead>Nom</TableHead>
                <TableHead>Fichier</TableHead>
                <TableHead>Taille</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {configs.map((config) => (
                <TableRow key={config.id}>
                  <TableCell className="font-mono font-medium">
                    {config.version}
                  </TableCell>
                  <TableCell>
                    {config.version_name || '—'}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {config.file_name}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {config.file_size ? formatFileSize(config.file_size) : '—'}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {config.is_stable && (
                        <Badge variant="default" className="text-xs">
                          Stable
                        </Badge>
                      )}
                      {config.is_active ? (
                        <Badge variant="outline" className="text-xs">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Inactive
                        </Badge>
                      )}
                      {config.is_deprecated && (
                        <Badge variant="destructive" className="text-xs">
                          Obsolète
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(config.created_at), 'dd/MM/yyyy', { locale: fr })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownload(config.id)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
