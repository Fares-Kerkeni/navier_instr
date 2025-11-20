'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus } from 'lucide-react'
import { CreateModelDialog } from './create-model-dialog'
import { ModelConfigList } from './model-config-list'

interface DeviceConfigManagementProps {
  manufacturerId: string
  manufacturerName: string
  initialModels: any[]
}

export function DeviceConfigManagement({
  manufacturerId,
  manufacturerName,
  initialModels
}: DeviceConfigManagementProps) {
  const [models, setModels] = useState(initialModels)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1)
    // Recharger les modèles
    window.location.reload()
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Modèles d'appareils</CardTitle>
              <CardDescription>
                {models.length} modèle{models.length > 1 ? 's' : ''} enregistré{models.length > 1 ? 's' : ''}
              </CardDescription>
            </div>
            <CreateModelDialog
              manufacturerId={manufacturerId}
              onSuccess={handleRefresh}
            />
          </div>
        </CardHeader>
      </Card>

      {models.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              Aucun modèle d'appareil enregistré
            </p>
            <CreateModelDialog
              manufacturerId={manufacturerId}
              onSuccess={handleRefresh}
            />
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue={models[0]?.id} className="w-full">
          <TabsList className="w-full justify-start overflow-x-auto">
            {models.map((model) => (
              <TabsTrigger key={model.id} value={model.id}>
                {model.model_name}
              </TabsTrigger>
            ))}
          </TabsList>

          {models.map((model) => (
            <TabsContent key={model.id} value={model.id}>
              <ModelConfigList
                model={model}
                manufacturerId={manufacturerId}
                onRefresh={handleRefresh}
              />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}
