'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Loader2, CheckCircle2, ArrowRight, ArrowLeft, Search } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { DeviceConfigVersion, DeviceWithConfig } from '@/lib/types/config.types'
import { useRouter } from 'next/navigation'

interface ConfigAssignmentWizardProps {
  manufacturerId: string
  availableModels: string[]
  userId: string
}

export function ConfigAssignmentWizard({
  manufacturerId,
  availableModels,
  userId,
}: ConfigAssignmentWizardProps) {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [deploying, setDeploying] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  // Étape 1: Sélection du modèle
  const [selectedModel, setSelectedModel] = useState<string>('')

  // Étape 2: Sélection de la version
  const [configVersions, setConfigVersions] = useState<DeviceConfigVersion[]>([])
  const [loadingVersions, setLoadingVersions] = useState(false)
  const [selectedVersion, setSelectedVersion] = useState<string>('')

  // Étape 3: Sélection des appareils
  const [devices, setDevices] = useState<DeviceWithConfig[]>([])
  const [loadingDevices, setLoadingDevices] = useState(false)
  const [selectedDevices, setSelectedDevices] = useState<Set<string>>(new Set())
  const [deviceSearchQuery, setDeviceSearchQuery] = useState('')

  // Charger les versions quand un modèle est sélectionné
  useEffect(() => {
    if (selectedModel && step === 2) {
      loadConfigVersions()
    }
  }, [selectedModel, step])

  // Charger les appareils quand une version est sélectionnée
  useEffect(() => {
    if (selectedModel && step === 3) {
      loadDevices()
    }
  }, [selectedModel, step])

  const loadConfigVersions = async () => {
    setLoadingVersions(true)
    try {
      const response = await fetch(
        `/api/config/versions?manufacturer_id=${manufacturerId}&model_name=${encodeURIComponent(selectedModel)}`
      )
      const data = await response.json()
      if (response.ok) {
        setConfigVersions(data.versions || [])
      } else {
        throw new Error(data.error)
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Impossible de charger les versions',
        variant: 'destructive',
      })
    } finally {
      setLoadingVersions(false)
    }
  }

  const loadDevices = async () => {
    setLoadingDevices(true)
    try {
      const response = await fetch(
        `/api/devices/by-model?manufacturer_id=${manufacturerId}&model_name=${encodeURIComponent(selectedModel)}`
      )
      const data = await response.json()
      if (response.ok) {
        setDevices(data.devices || [])
      } else {
        throw new Error(data.error)
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Impossible de charger les appareils',
        variant: 'destructive',
      })
    } finally {
      setLoadingDevices(false)
    }
  }

  const handleNextStep = () => {
    if (step === 1 && !selectedModel) {
      toast({
        title: 'Sélection requise',
        description: 'Veuillez sélectionner un modèle',
        variant: 'destructive',
      })
      return
    }
    if (step === 2 && !selectedVersion) {
      toast({
        title: 'Sélection requise',
        description: 'Veuillez sélectionner une version',
        variant: 'destructive',
      })
      return
    }
    if (step === 3 && selectedDevices.size === 0) {
      toast({
        title: 'Sélection requise',
        description: 'Veuillez sélectionner au moins un appareil',
        variant: 'destructive',
      })
      return
    }

    setStep(step + 1)
  }

  const handlePrevStep = () => {
    setStep(step - 1)
  }

  const handleDeploy = async () => {
    setDeploying(true)
    try {
      const deviceIds = Array.from(selectedDevices)

      const response = await fetch('/api/config/deploy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          config_version_id: selectedVersion,
          device_ids: deviceIds,
          deployed_by: userId,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors du déploiement')
      }

      toast({
        title: 'Déploiement lancé',
        description: `Configuration déployée vers ${deviceIds.length} appareil(s)`,
      })

      // Rediriger vers la page des déploiements
      router.push('/dashboard/manufacturer/deployments')
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Une erreur est survenue',
        variant: 'destructive',
      })
    } finally {
      setDeploying(false)
    }
  }

  const toggleDevice = (deviceId: string) => {
    const newSelected = new Set(selectedDevices)
    if (newSelected.has(deviceId)) {
      newSelected.delete(deviceId)
    } else {
      newSelected.add(deviceId)
    }
    setSelectedDevices(newSelected)
  }

  const selectAllDevices = () => {
    setSelectedDevices(new Set(devices.map(d => d.device_id)))
  }

  const deselectAllDevices = () => {
    setSelectedDevices(new Set())
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Indicateur d'étapes */}
      <div className="mb-8">
        <div className="flex items-center justify-center gap-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-medium ${
                  s === step
                    ? 'bg-primary text-primary-foreground'
                    : s < step
                    ? 'bg-green-500 text-white'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {s < step ? <CheckCircle2 className="h-5 w-5" /> : s}
              </div>
              <span className="text-sm font-medium">
                {s === 1 && 'Modèle'}
                {s === 2 && 'Version'}
                {s === 3 && 'Appareils'}
              </span>
              {s < 3 && <ArrowRight className="h-4 w-4 text-muted-foreground ml-2" />}
            </div>
          ))}
        </div>
      </div>

      {/* Étape 1: Sélection du modèle */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>1. Sélectionner le modèle</CardTitle>
            <CardDescription>
              Choisissez le modèle d'appareil pour lequel vous souhaitez déployer une configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            {availableModels.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Aucun modèle disponible. Ajoutez d'abord des appareils.
              </p>
            ) : (
              <RadioGroup value={selectedModel} onValueChange={setSelectedModel}>
                <div className="space-y-3">
                  {availableModels.map((model) => (
                    <div
                      key={model}
                      className="flex items-center space-x-3 p-4 rounded-lg border hover:bg-accent cursor-pointer"
                      onClick={() => setSelectedModel(model)}
                    >
                      <RadioGroupItem value={model} id={model} />
                      <Label htmlFor={model} className="flex-1 cursor-pointer font-medium">
                        {model}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            )}

            <div className="mt-6 flex justify-end">
              <Button onClick={handleNextStep} disabled={!selectedModel}>
                Suivant
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Étape 2: Sélection de la version */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>2. Sélectionner la version</CardTitle>
            <CardDescription>
              Choisissez la version de configuration à déployer sur les appareils {selectedModel}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingVersions ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : configVersions.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Aucune version disponible pour ce modèle.
              </p>
            ) : (
              <RadioGroup value={selectedVersion} onValueChange={setSelectedVersion}>
                <div className="space-y-3">
                  {configVersions.map((version) => (
                    <div
                      key={version.id}
                      className="flex items-center space-x-3 p-4 rounded-lg border hover:bg-accent cursor-pointer"
                      onClick={() => setSelectedVersion(version.id)}
                    >
                      <RadioGroupItem value={version.id} id={version.id} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Label htmlFor={version.id} className="cursor-pointer font-medium">
                            v{version.version}
                          </Label>
                          {version.version_name && (
                            <span className="text-sm text-muted-foreground">
                              ({version.version_name})
                            </span>
                          )}
                          {version.is_stable && (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              Stable
                            </Badge>
                          )}
                        </div>
                        {version.description && (
                          <p className="text-sm text-muted-foreground">{version.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            )}

            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={handlePrevStep}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Précédent
              </Button>
              <Button onClick={handleNextStep} disabled={!selectedVersion || loadingVersions}>
                Suivant
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Étape 3: Sélection des appareils */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>3. Sélectionner les appareils</CardTitle>
            <CardDescription>
              Choisissez les appareils {selectedModel} sur lesquels déployer la configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingDevices ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : devices.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Aucun appareil disponible pour ce modèle.
              </p>
            ) : (
              <>
                {/* Barre de recherche */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Rechercher par numéro de série ou nom..."
                      value={deviceSearchQuery}
                      onChange={(e) => setDeviceSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm text-muted-foreground">
                    {selectedDevices.size} / {devices.filter(d =>
                      d.serial_number.toLowerCase().includes(deviceSearchQuery.toLowerCase()) ||
                      (d.location_name?.toLowerCase() || '').includes(deviceSearchQuery.toLowerCase())
                    ).length} appareil(s) sélectionné(s)
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={selectAllDevices}>
                      Tout sélectionner
                    </Button>
                    <Button variant="outline" size="sm" onClick={deselectAllDevices}>
                      Tout désélectionner
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {devices
                    .filter(device =>
                      device.serial_number.toLowerCase().includes(deviceSearchQuery.toLowerCase()) ||
                      (device.location_name?.toLowerCase() || '').includes(deviceSearchQuery.toLowerCase())
                    )
                    .map((device) => {
                    const isSelected = selectedDevices.has(device.device_id)
                    const hasCurrentConfig = !!device.current_config_version_id
                    const hasSelectedConfig = device.current_config_version_id === selectedVersion

                    return (
                      <div
                        key={device.device_id}
                        className={`flex items-center space-x-3 p-4 rounded-lg border cursor-pointer ${
                          isSelected ? 'bg-accent border-primary' : 'hover:bg-accent'
                        }`}
                        onClick={() => toggleDevice(device.device_id)}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleDevice(device.device_id)}
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{device.serial_number}</span>
                            {device.location_name && (
                              <span className="text-sm text-muted-foreground">
                                ({device.location_name})
                              </span>
                            )}
                          </div>
                          {hasCurrentConfig && (
                            <div className="text-sm text-muted-foreground">
                              Config actuelle: v{device.config_version}
                              {hasSelectedConfig && (
                                <Badge variant="outline" className="ml-2 bg-blue-50 text-blue-700 border-blue-200">
                                  Déjà installée
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Message si aucun résultat de recherche */}
                {deviceSearchQuery && devices.filter(d =>
                  d.serial_number.toLowerCase().includes(deviceSearchQuery.toLowerCase()) ||
                  (d.location_name?.toLowerCase() || '').includes(deviceSearchQuery.toLowerCase())
                ).length === 0 && (
                  <p className="text-muted-foreground text-center py-8">
                    Aucun appareil ne correspond à votre recherche
                  </p>
                )}
              </>
            )}

            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={handlePrevStep}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Précédent
              </Button>
              <Button
                onClick={handleDeploy}
                disabled={selectedDevices.size === 0 || deploying || loadingDevices}
              >
                {deploying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Déployer sur {selectedDevices.size} appareil(s)
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
