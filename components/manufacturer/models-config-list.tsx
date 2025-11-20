'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Package, ChevronDown, ChevronRight } from 'lucide-react'
import { DeviceModelSummary, DeviceConfigVersion } from '@/lib/types/config.types'
import { UploadConfigDialog } from './upload-config-dialog'

interface ModelsConfigListProps {
  models: DeviceModelSummary[]
  configVersionsByModel: Record<string, DeviceConfigVersion[]>
  manufacturerId: string
}

export function ModelsConfigList({
  models,
  configVersionsByModel,
  manufacturerId,
}: ModelsConfigListProps) {
  const router = useRouter()
  const [expandedModels, setExpandedModels] = useState<Set<string>>(new Set())
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [selectedModel, setSelectedModel] = useState<string | null>(null)

  const toggleModel = (modelName: string) => {
    const newExpanded = new Set(expandedModels)
    if (newExpanded.has(modelName)) {
      newExpanded.delete(modelName)
    } else {
      newExpanded.add(modelName)
    }
    setExpandedModels(newExpanded)
  }

  const handleAddVersion = (modelName: string) => {
    setSelectedModel(modelName)
    setUploadDialogOpen(true)
  }

  const handleUploadSuccess = () => {
    setUploadDialogOpen(false)
    setSelectedModel(null)
    router.refresh() // Recharger les données
  }

  if (models.length === 0) {
    return (
      <Card className="border-yellow-500/50 bg-yellow-500/5">
        <CardHeader>
          <CardTitle>Aucun modèle trouvé</CardTitle>
          <CardDescription>
            Aucun appareil n'est enregistré pour votre fabricant.
            Ajoutez d'abord des appareils pour pouvoir gérer leurs configurations.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {models.map((model) => {
        const isExpanded = expandedModels.has(model.model_name)
        const configs = configVersionsByModel[model.model_name] || []
        const stableConfig = configs.find(c => c.is_stable)

        return (
          <Card key={model.model_name} className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => toggleModel(model.model_name)}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Package className="h-5 w-5 text-muted-foreground" />
                      <CardTitle className="text-xl">{model.model_name}</CardTitle>
                    </div>
                    <CardDescription className="flex items-center gap-4">
                      <span>{model.device_count} appareil{model.device_count > 1 ? 's' : ''}</span>
                      <span>•</span>
                      <span>{model.config_versions_count} version{model.config_versions_count > 1 ? 's' : ''}</span>
                      {stableConfig && (
                        <>
                          <span>•</span>
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            Stable: {stableConfig.version}
                          </Badge>
                        </>
                      )}
                    </CardDescription>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleAddVersion(model.model_name)}
                  className="ml-2"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle version
                </Button>
              </div>
            </CardHeader>

            {isExpanded && (
              <CardContent className="pt-0">
                {configs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p className="mb-2">Aucune configuration disponible</p>
                    <p className="text-sm">Cliquez sur "Nouvelle version" pour en ajouter une</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {configs.map((config) => (
                      <div
                        key={config.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium">v{config.version}</span>
                              {config.version_name && (
                                <span className="text-sm text-muted-foreground">
                                  ({config.version_name})
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {config.is_stable && (
                                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                  Stable
                                </Badge>
                              )}
                              {config.is_active && (
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                  Active
                                </Badge>
                              )}
                              {config.is_deprecated && (
                                <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
                                  Obsolète
                                </Badge>
                              )}
                              {config.devices_count !== undefined && config.devices_count > 0 && (
                                <span className="text-sm text-muted-foreground">
                                  {config.devices_count} appareil{config.devices_count > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              // Download config
                              window.open(`/api/config/download/${config.id}`, '_blank')
                            }}
                          >
                            Télécharger
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        )
      })}

      {selectedModel && (
        <UploadConfigDialog
          open={uploadDialogOpen}
          onOpenChange={setUploadDialogOpen}
          modelName={selectedModel}
          manufacturerId={manufacturerId}
          onSuccess={handleUploadSuccess}
        />
      )}
    </div>
  )
}
