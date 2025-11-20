'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Package, Building2, AlertCircle, CheckCircle2 } from 'lucide-react'

interface Device {
  id: string
  serial_number: string
  name: string
  model: string
  status: string
  created_at: string
}

interface Laboratory {
  id: string
  name: string
  address: string | null
}

export default function AssignDevicesPage() {
  const [unassignedDevices, setUnassignedDevices] = useState<Device[]>([])
  const [laboratories, setLaboratories] = useState<Laboratory[]>([])
  const [selectedLabs, setSelectedLabs] = useState<{ [key: string]: string }>({})
  const [loading, setLoading] = useState(true)
  const [assigning, setAssigning] = useState<{ [key: string]: boolean }>({})

  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    setLoading(true)

    // Récupérer les appareils non assignés
    const { data: devices } = await supabase
      .from('devices')
      .select('id, serial_number, name, model, status, created_at')
      .is('laboratory_id', null)
      .order('created_at', { ascending: false })

    // Récupérer tous les laboratoires
    const { data: labs } = await supabase
      .from('laboratories')
      .select('id, name, address')
      .order('name')

    setUnassignedDevices(devices || [])
    setLaboratories(labs || [])
    setLoading(false)
  }

  async function assignDevice(deviceId: string) {
    const labId = selectedLabs[deviceId]
    if (!labId) return

    setAssigning({ ...assigning, [deviceId]: true })

    const { error } = await supabase
      .from('devices')
      .update({ laboratory_id: labId })
      .eq('id', deviceId)

    if (error) {
      console.error('Erreur assignation:', error)
      alert('Erreur lors de l\'assignation')
    } else {
      // Supprimer l'appareil de la liste
      setUnassignedDevices(unassignedDevices.filter(d => d.id !== deviceId))
      // Réinitialiser la sélection
      const newSelectedLabs = { ...selectedLabs }
      delete newSelectedLabs[deviceId]
      setSelectedLabs(newSelectedLabs)
    }

    setAssigning({ ...assigning, [deviceId]: false })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Assigner des Appareils</h1>
        <p className="text-muted-foreground mt-2">
          Assignez les appareils non affectés aux laboratoires clients
        </p>
      </div>

      {/* Statistiques */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Appareils Non Assignés
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unassignedDevices.length}</div>
            <p className="text-xs text-muted-foreground">
              En attente d'assignation
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Laboratoires Disponibles
            </CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{laboratories.length}</div>
            <p className="text-xs text-muted-foreground">
              Clients enregistrés
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Statut
            </CardTitle>
            {unassignedDevices.length === 0 ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-yellow-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {unassignedDevices.length === 0 ? 'À jour' : 'En attente'}
            </div>
            <p className="text-xs text-muted-foreground">
              {unassignedDevices.length === 0
                ? 'Tous les appareils sont assignés'
                : `${unassignedDevices.length} appareil${unassignedDevices.length > 1 ? 's' : ''} à assigner`
              }
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Liste des appareils */}
      {unassignedDevices.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Aucun appareil en attente</h3>
            <p className="text-muted-foreground text-center">
              Tous les appareils ont été assignés à un laboratoire
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Appareils Non Assignés</CardTitle>
            <CardDescription>
              Sélectionnez un laboratoire pour chaque appareil et cliquez sur "Assigner"
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {unassignedDevices.map((device) => (
                <div
                  key={device.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold">{device.serial_number}</h3>
                      <Badge variant={device.status === 'online' ? 'default' : 'secondary'}>
                        {device.status === 'online' ? 'En ligne' : 'Hors ligne'}
                      </Badge>
                      {device.serial_number === 'test' && (
                        <Badge variant="outline" className="bg-yellow-50">
                          Auto-provisionné
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <span className="font-medium">Modèle:</span> {device.model}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Créé le {new Date(device.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Select
                      value={selectedLabs[device.id] || ''}
                      onValueChange={(value) =>
                        setSelectedLabs({ ...selectedLabs, [device.id]: value })
                      }
                    >
                      <SelectTrigger className="w-[250px]">
                        <SelectValue placeholder="Sélectionner un laboratoire" />
                      </SelectTrigger>
                      <SelectContent>
                        {laboratories.map((lab) => (
                          <SelectItem key={lab.id} value={lab.id}>
                            {lab.name}
                            {lab.address && (
                              <span className="text-xs text-muted-foreground ml-2">
                                • {lab.address}
                              </span>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Button
                      onClick={() => assignDevice(device.id)}
                      disabled={!selectedLabs[device.id] || assigning[device.id]}
                    >
                      {assigning[device.id] ? 'Assignation...' : 'Assigner'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
