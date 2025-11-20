'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Package, Building2, AlertCircle, CheckCircle2, ArrowRight, MapPin, Calendar, Zap } from 'lucide-react'

type Profile = Database['public']['Tables']['profiles']['Row']

interface Device {
  id: string
  serial_number: string
  name: string
  model: string
  status: string
  created_at: string
  additional_info?: any
}

interface Laboratory {
  id: string
  name: string
  address: string | null
  description?: string | null
}

interface AssignDevicesPageProps {
  user: User
  profile: Profile | null
  initialDevices: Device[]
  initialLaboratories: Laboratory[]
}

export function AssignDevicesPage({
  user,
  profile,
  initialDevices,
  initialLaboratories
}: AssignDevicesPageProps) {
  const router = useRouter()
  const [unassignedDevices, setUnassignedDevices] = useState<Device[]>(initialDevices)
  const [laboratories] = useState<Laboratory[]>(initialLaboratories)
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null)
  const [selectedLab, setSelectedLab] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)

  const supabase = createClient()

  async function assignDevice() {
    if (!selectedDevice || !selectedLab) return

    setAssigning(true)

    try {
      // Utiliser l'API route qui a accès au SERVICE ROLE KEY
      const response = await fetch('/api/assign-device', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deviceId: selectedDevice,
          laboratoryId: selectedLab,
        }),
      })

      const result = await response.json()

      if (!response.ok || result.error) {
        console.error('Erreur assignation:', result.error)
        alert(`Erreur lors de l'assignation: ${result.error}`)
      } else {
        // Message de succès
        const deviceName = unassignedDevices.find(d => d.id === selectedDevice)?.serial_number
        const labName = laboratories.find(l => l.id === selectedLab)?.name

        // Supprimer l'appareil de la liste locale
        setUnassignedDevices(unassignedDevices.filter(d => d.id !== selectedDevice))
        setSelectedDevice(null)
        setSelectedLab(null)

        alert(`✅ Appareil "${deviceName}" assigné au laboratoire "${labName}"`)

        // Recharger complètement la page pour mettre à jour toutes les données
        setTimeout(() => {
          window.location.reload()
        }, 500)
      }
    } catch (error: any) {
      console.error('Erreur réseau:', error)
      alert('Erreur réseau lors de l\'assignation')
    }

    setAssigning(false)
  }

  const selectedDeviceObj = unassignedDevices.find(d => d.id === selectedDevice)
  const selectedLabObj = laboratories.find(l => l.id === selectedLab)

  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer/assign-devices">
      <div className="flex flex-col gap-6 p-8 h-screen overflow-hidden">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Assigner des Appareils</h1>
          <p className="text-lg text-muted-foreground">
            Sélectionnez un appareil et un laboratoire pour créer une assignation
          </p>
        </div>

        {/* Statistiques */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-blue-500/20 bg-blue-500/5">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Appareils Non Assignés</CardTitle>
              <Package className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-500">{unassignedDevices.length}</div>
              <p className="text-xs text-muted-foreground mt-1">En attente d'assignation</p>
            </CardContent>
          </Card>

          <Card className="border-green-500/20 bg-green-500/5">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Laboratoires Disponibles</CardTitle>
              <Building2 className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-500">{laboratories.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Clients enregistrés</p>
            </CardContent>
          </Card>

          <Card className={unassignedDevices.length === 0 ? "border-green-500/20 bg-green-500/5" : "border-yellow-500/20 bg-yellow-500/5"}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Statut</CardTitle>
              {unassignedDevices.length === 0 ? (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-yellow-500" />
              )}
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${unassignedDevices.length === 0 ? 'text-green-500' : 'text-yellow-500'}`}>
                {unassignedDevices.length === 0 ? 'À jour' : 'En attente'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {unassignedDevices.length === 0 ? 'Tous assignés' : `${unassignedDevices.length} à assigner`}
              </p>
            </CardContent>
          </Card>
        </div>

        {unassignedDevices.length === 0 ? (
          <Card className="flex-1">
            <CardContent className="flex flex-col items-center justify-center h-full">
              <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
              <h3 className="text-2xl font-semibold mb-2">Excellent travail !</h3>
              <p className="text-muted-foreground text-center text-lg">
                Tous les appareils ont été assignés à un laboratoire
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Interface d'assignation */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-6 flex-1 overflow-hidden">
              {/* Colonne Appareils */}
              <Card className="flex flex-col overflow-hidden">
                <CardHeader className="border-b bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Appareils Non Assignés
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Cliquez sur un appareil pour le sélectionner
                      </CardDescription>
                    </div>
                    <Badge variant="secondary" className="text-lg px-3 py-1">
                      {unassignedDevices.length}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-4">
                  <div className="grid gap-3">
                    {unassignedDevices.map((device) => {
                      const isSelected = selectedDevice === device.id
                      const isAutoProvisioned = device.additional_info?.auto_provisioned

                      return (
                        <div
                          key={device.id}
                          onClick={() => setSelectedDevice(device.id)}
                          className={`
                            group relative p-4 rounded-lg border-2 cursor-pointer transition-all
                            ${isSelected
                              ? 'border-blue-500 bg-blue-500/10 shadow-lg scale-[1.02]'
                              : 'border-border hover:border-blue-300 hover:bg-accent/50'
                            }
                          `}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <h3 className={`font-bold text-lg ${isSelected ? 'text-blue-500' : ''}`}>
                                  {device.serial_number}
                                </h3>
                                <Badge variant={device.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                                  {device.status === 'active' ? '🟢 En ligne' : '⚫ Hors ligne'}
                                </Badge>
                              </div>

                              <div className="space-y-1 text-sm">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Package className="h-3.5 w-3.5" />
                                  <span className="font-medium">Modèle:</span>
                                  <span>{device.model}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Calendar className="h-3.5 w-3.5" />
                                  <span className="font-medium">Créé:</span>
                                  <span>{new Date(device.created_at).toLocaleDateString('fr-FR')}</span>
                                </div>
                              </div>

                              {isAutoProvisioned && (
                                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
                                  <Zap className="h-3 w-3 mr-1" />
                                  Auto-provisionné
                                </Badge>
                              )}
                            </div>

                            {isSelected && (
                              <div className="absolute -right-1 -top-1">
                                <div className="bg-blue-500 text-white rounded-full p-1.5">
                                  <CheckCircle2 className="h-4 w-4" />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Bouton d'assignation central */}
              <div className="hidden lg:flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                  <div className={`
                    p-6 rounded-full transition-all
                    ${selectedDevice && selectedLab
                      ? 'bg-gradient-to-r from-blue-500 to-green-500 shadow-xl scale-110'
                      : 'bg-muted'
                    }
                  `}>
                    <ArrowRight className={`h-8 w-8 ${selectedDevice && selectedLab ? 'text-white' : 'text-muted-foreground'}`} />
                  </div>

                  {selectedDevice && selectedLab && (
                    <Button
                      size="lg"
                      onClick={assignDevice}
                      disabled={assigning}
                      className="bg-gradient-to-r from-blue-500 to-green-500 hover:from-blue-600 hover:to-green-600 text-white font-bold px-8 shadow-lg"
                    >
                      {assigning ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Assignation...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-5 w-5 mr-2" />
                          Assigner
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>

              {/* Colonne Laboratoires */}
              <Card className="flex flex-col overflow-hidden">
                <CardHeader className="border-b bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Building2 className="h-5 w-5" />
                        Laboratoires Clients
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Cliquez sur un laboratoire pour le sélectionner
                      </CardDescription>
                    </div>
                    <Badge variant="secondary" className="text-lg px-3 py-1">
                      {laboratories.length}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-4">
                  <div className="grid gap-3">
                    {laboratories.map((lab) => {
                      const isSelected = selectedLab === lab.id

                      return (
                        <div
                          key={lab.id}
                          onClick={() => setSelectedLab(lab.id)}
                          className={`
                            group relative p-4 rounded-lg border-2 cursor-pointer transition-all
                            ${isSelected
                              ? 'border-green-500 bg-green-500/10 shadow-lg scale-[1.02]'
                              : 'border-border hover:border-green-300 hover:bg-accent/50'
                            }
                          `}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 space-y-2">
                              <h3 className={`font-bold text-lg ${isSelected ? 'text-green-500' : ''}`}>
                                {lab.name}
                              </h3>

                              <div className="space-y-1 text-sm">
                                {lab.address && (
                                  <div className="flex items-start gap-2 text-muted-foreground">
                                    <MapPin className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                                    <span>{lab.address}</span>
                                  </div>
                                )}
                                {lab.description && (
                                  <p className="text-muted-foreground text-xs line-clamp-2">
                                    {lab.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            {isSelected && (
                              <div className="absolute -right-1 -top-1">
                                <div className="bg-green-500 text-white rounded-full p-1.5">
                                  <CheckCircle2 className="h-4 w-4" />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Bouton mobile */}
            <div className="lg:hidden">
              {selectedDevice && selectedLab && (
                <Card className="border-2 border-blue-500">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <div>
                          <p className="text-muted-foreground">Appareil sélectionné:</p>
                          <p className="font-bold text-blue-500">{selectedDeviceObj?.serial_number}</p>
                        </div>
                        <ArrowRight className="h-5 w-5 text-muted-foreground" />
                        <div className="text-right">
                          <p className="text-muted-foreground">Laboratoire sélectionné:</p>
                          <p className="font-bold text-green-500">{selectedLabObj?.name}</p>
                        </div>
                      </div>
                      <Button
                        size="lg"
                        onClick={assignDevice}
                        disabled={assigning}
                        className="w-full bg-gradient-to-r from-blue-500 to-green-500 hover:from-blue-600 hover:to-green-600 text-white font-bold"
                      >
                        {assigning ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Assignation en cours...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-5 w-5 mr-2" />
                            Assigner l'appareil
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
