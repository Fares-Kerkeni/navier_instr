'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Send, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'

interface DeployConfigDialogProps {
  modelId: string
  manufacturerId: string
  onSuccess?: () => void
  trigger?: React.ReactNode
}

export function DeployConfigDialog({
  modelId,
  manufacturerId,
  onSuccess,
  trigger
}: DeployConfigDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const { toast } = useToast()

  const [configs, setConfigs] = useState<any[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [selectedConfig, setSelectedConfig] = useState('')
  const [selectedDevices, setSelectedDevices] = useState<string[]>([])

  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open, modelId])

  const loadData = async () => {
    setLoadingData(true)
    try {
      const supabase = createClient()

      // Charger les configurations actives pour ce modèle
      const { data: configsData } = await supabase
        .from('device_config_versions')
        .select('*')
        .eq('model_id', modelId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      // Charger les appareils qui utilisent ce modèle
      const { data: devicesData } = await supabase
        .from('devices')
        .select('id, name, serial_number, status, model_id, current_config_version_id')
        .eq('model_id', modelId)
        .eq('manufacturer_id', manufacturerId)
        .order('name')

      setConfigs(configsData || [])
      setDevices(devicesData || [])
    } catch (error: any) {
      console.error('Error loading data:', error)
    } finally {
      setLoadingData(false)
    }
  }

  const handleDeploy = async () => {
    if (!selectedConfig) {
      toast({
        title: 'Erreur',
        description: 'Veuillez sélectionner une configuration',
        variant: 'destructive',
      })
      return
    }

    if (selectedDevices.length === 0) {
      toast({
        title: 'Erreur',
        description: 'Veuillez sélectionner au moins un appareil',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)

    try {
      const deployPromises = selectedDevices.map(deviceId =>
        fetch('/api/config/deploy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            device_id: deviceId,
            config_version_id: selectedConfig,
          }),
        }).then(res => res.json())
      )

      const results = await Promise.all(deployPromises)

      const failures = results.filter(r => !r.success)

      if (failures.length === 0) {
        toast({
          title: 'Succès',
          description: `Configuration déployée sur ${selectedDevices.length} appareil(s)`,
        })
      } else {
        toast({
          title: 'Déploiement partiel',
          description: `${results.length - failures.length}/${results.length} déploiements réussis`,
          variant: 'destructive',
        })
      }

      setOpen(false)
      setSelectedConfig('')
      setSelectedDevices([])
      onSuccess?.()
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Une erreur est survenue',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const toggleDevice = (deviceId: string) => {
    setSelectedDevices(prev =>
      prev.includes(deviceId)
        ? prev.filter(id => id !== deviceId)
        : [...prev, deviceId]
    )
  }

  const selectAll = () => {
    setSelectedDevices(devices.map(d => d.id))
  }

  const deselectAll = () => {
    setSelectedDevices([])
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline">
            <Send className="mr-2 h-4 w-4" />
            Déployer
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Déployer une configuration</DialogTitle>
          <DialogDescription>
            Sélectionnez une version de configuration et les appareils cibles
          </DialogDescription>
        </DialogHeader>

        {loadingData ? (
          <div className="py-8 text-center text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
            Chargement...
          </div>
        ) : (
          <div className="grid gap-6 py-4">
            {/* Sélection de la configuration */}
            <div className="grid gap-2">
              <Label>Version de configuration *</Label>
              <Select value={selectedConfig} onValueChange={setSelectedConfig}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une version" />
                </SelectTrigger>
                <SelectContent>
                  {configs.map((config) => (
                    <SelectItem key={config.id} value={config.id}>
                      <div className="flex items-center gap-2">
                        <span className="font-mono">{config.version}</span>
                        {config.version_name && (
                          <span className="text-muted-foreground">
                            - {config.version_name}
                          </span>
                        )}
                        {config.is_stable && (
                          <Badge variant="default" className="text-xs ml-2">
                            Stable
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {configs.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Aucune configuration active disponible
                </p>
              )}
            </div>

            {/* Sélection des appareils */}
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Appareils cibles *</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={selectAll}
                  >
                    Tout sélectionner
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={deselectAll}
                  >
                    Tout désélectionner
                  </Button>
                </div>
              </div>

              <div className="border rounded-md max-h-[300px] overflow-y-auto">
                {devices.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">
                    Aucun appareil trouvé pour ce modèle
                  </p>
                ) : (
                  <div className="divide-y">
                    {devices.map((device) => {
                      const hasCurrentVersion = device.current_config_version_id === selectedConfig
                      return (
                        <label
                          key={device.id}
                          className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50"
                        >
                          <input
                            type="checkbox"
                            checked={selectedDevices.includes(device.id)}
                            onChange={() => toggleDevice(device.id)}
                            className="h-4 w-4"
                          />
                          <div className="flex-1">
                            <div className="font-medium">{device.name}</div>
                            <div className="text-sm text-muted-foreground">
                              SN: {device.serial_number}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Badge
                              variant={device.status === 'active' ? 'default' : 'secondary'}
                              className="text-xs"
                            >
                              {device.status}
                            </Badge>
                            {hasCurrentVersion && (
                              <Badge variant="outline" className="text-xs">
                                Version actuelle
                              </Badge>
                            )}
                          </div>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {selectedDevices.length} appareil(s) sélectionné(s)
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            Annuler
          </Button>
          <Button
            onClick={handleDeploy}
            disabled={loading || loadingData || !selectedConfig || selectedDevices.length === 0}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Déployer sur {selectedDevices.length} appareil(s)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
