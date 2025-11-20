'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { ManufacturerDevicesMap } from './manufacturer-devices-map'
import { ManufacturerAccessCodes } from './manufacturer-access-codes'
import { Plus, Check, X, PackageSearch, Map, Key } from 'lucide-react'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: { name: string } | null
}
type Laboratory = Database['public']['Tables']['laboratories']['Row']

type ManufacturerTab = 'devices' | 'map' | 'access-codes'

interface ManufacturerPageContentProps {
  user: User
  profile: Profile | null
  devices: Device[]
  laboratories: Laboratory[]
}

export function ManufacturerPageContent({
  user,
  profile,
  devices: initialDevices,
  laboratories
}: ManufacturerPageContentProps) {
  const [activeTab, setActiveTab] = useState<ManufacturerTab>('devices')
  const [devices, setDevices] = useState(initialDevices)
  const [isAddingDevice, setIsAddingDevice] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Formulaire ajout appareil
  const [serialNumber, setSerialNumber] = useState('')
  const [deviceName, setDeviceName] = useState('')
  const [deviceModel, setDeviceModel] = useState('')
  const [firmwareVersion, setFirmwareVersion] = useState('1.0.0')

  // Assignation
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null)
  const [selectedLab, setSelectedLab] = useState<string>('')

  const router = useRouter()
  const supabase = createClient()

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      const { data, error } = await supabase
        .from('devices')
        .insert({
          serial_number: serialNumber,
          name: deviceName || `Appareil ${serialNumber}`,
          model: deviceModel,
          firmware_version: firmwareVersion,
          status: 'offline',
          manufacturer_id: null, // Sera géré plus tard avec les manufacturers
          laboratory_id: null
        })
        .select()
        .single()

      if (error) throw error

      setDevices([data, ...devices])
      setMessage({ type: 'success', text: `Appareil ${serialNumber} ajouté avec succès!` })

      // Reset form
      setSerialNumber('')
      setDeviceName('')
      setDeviceModel('')
      setFirmwareVersion('1.0.0')
      setIsAddingDevice(false)

      router.refresh()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erreur lors de l\'ajout de l\'appareil' })
    } finally {
      setLoading(false)
    }
  }

  const handleAssignDevice = async () => {
    if (!selectedDevice || !selectedLab) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('devices')
        .update({
          laboratory_id: selectedLab,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedDevice)

      if (error) throw error

      // Update local state
      setDevices(devices.map(d =>
        d.id === selectedDevice
          ? { ...d, laboratory_id: selectedLab, laboratory: laboratories.find(l => l.id === selectedLab) }
          : d
      ))

      setMessage({ type: 'success', text: 'Appareil assigné au laboratoire avec succès!' })
      setSelectedDevice(null)
      setSelectedLab('')
      router.refresh()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleUnassignDevice = async (deviceId: string) => {
    if (!confirm('Retirer cet appareil du laboratoire ?')) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('devices')
        .update({
          laboratory_id: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', deviceId)

      if (error) throw error

      setDevices(devices.map(d =>
        d.id === deviceId
          ? { ...d, laboratory_id: null, laboratory: null }
          : d
      ))

      setMessage({ type: 'success', text: 'Appareil retiré du laboratoire' })
      router.refresh()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const unassignedDevices = devices.filter(d => !d.laboratory_id)
  const assignedDevices = devices.filter(d => d.laboratory_id)

  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer">
      <div className="flex flex-col gap-6 p-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Interface Constructeur</h1>
          <p className="text-lg text-muted-foreground">
            Gérez votre parc d'appareils et assignez-les aux laboratoires
          </p>
        </div>

        {message && (
          <Alert className={`mb-6 ${message.type === 'success' ? 'border-green-500 bg-green-50 dark:bg-green-950' : 'border-red-500 bg-red-50 dark:bg-red-950'}`}>
            <AlertDescription className={message.type === 'success' ? 'text-green-800 dark:text-green-200' : 'text-red-800 dark:text-red-200'}>
              {message.text}
            </AlertDescription>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ManufacturerTab)} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-flex">
            <TabsTrigger value="devices" className="gap-2">
              <PackageSearch className="h-4 w-4" />
              Gestion des Appareils
            </TabsTrigger>
            <TabsTrigger value="map" className="gap-2">
              <Map className="h-4 w-4" />
              Carte des Appareils
            </TabsTrigger>
            <TabsTrigger value="access-codes" className="gap-2">
              <Key className="h-4 w-4" />
              Accès Temporaires
            </TabsTrigger>
          </TabsList>

          <TabsContent value="devices" className="space-y-6">
            <div className="flex justify-end">
              <Button
                onClick={() => setIsAddingDevice(!isAddingDevice)}
                variant={isAddingDevice ? "outline" : "default"}
              >
                {isAddingDevice ? (
                  <>
                    <X className="mr-2 h-4 w-4" />
                    Annuler
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Nouvel Appareil
                  </>
                )}
              </Button>
            </div>

            {/* Statistiques */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardDescription>Total Appareils</CardDescription>
                  <CardTitle className="text-3xl text-blue-600 dark:text-blue-400">{devices.length}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Non Assignés</CardDescription>
                  <CardTitle className="text-3xl text-gray-600 dark:text-gray-400">{unassignedDevices.length}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Assignés</CardDescription>
                  <CardTitle className="text-3xl text-green-600 dark:text-green-400">{assignedDevices.length}</CardTitle>
                </CardHeader>
              </Card>
            </div>

            {/* Formulaire Ajout Appareil */}
            {isAddingDevice && (
              <Card>
                <CardHeader>
                  <CardTitle>Ajouter un Nouvel Appareil</CardTitle>
                  <CardDescription>Enregistrez un nouvel appareil dans votre parc</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddDevice} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="serialNumber">Numéro de Série *</Label>
                        <Input
                          id="serialNumber"
                          type="text"
                          value={serialNumber}
                          onChange={(e) => setSerialNumber(e.target.value)}
                          required
                          placeholder="SN-2024-001"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="deviceName">Nom de l'Appareil</Label>
                        <Input
                          id="deviceName"
                          type="text"
                          value={deviceName}
                          onChange={(e) => setDeviceName(e.target.value)}
                          placeholder="Appareil Paris 01"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="deviceModel">Modèle</Label>
                        <Input
                          id="deviceModel"
                          type="text"
                          value={deviceModel}
                          onChange={(e) => setDeviceModel(e.target.value)}
                          placeholder="AirSampler Pro 3000"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="firmwareVersion">Version Firmware</Label>
                        <Input
                          id="firmwareVersion"
                          type="text"
                          value={firmwareVersion}
                          onChange={(e) => setFirmwareVersion(e.target.value)}
                          placeholder="1.0.0"
                        />
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={loading || !serialNumber}
                      className="w-full"
                    >
                      {loading ? 'Ajout en cours...' : 'Ajouter l\'Appareil'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Liste des Appareils Non Assignés */}
            <Card>
              <CardHeader>
                <CardTitle>Appareils Non Assignés ({unassignedDevices.length})</CardTitle>
                <CardDescription>Appareils disponibles pour assignation</CardDescription>
              </CardHeader>
              <CardContent>
                {unassignedDevices.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Aucun appareil non assigné</p>
                ) : (
                  <div className="space-y-3">
                    {unassignedDevices.map((device) => (
                      <div
                        key={device.id}
                        className="p-4 border rounded-lg flex items-center justify-between hover:bg-accent"
                      >
                        <div>
                          <p className="font-medium">{device.name || device.serial_number}</p>
                          <p className="text-sm text-muted-foreground">S/N: {device.serial_number}</p>
                          {device.model && <p className="text-sm text-muted-foreground">Modèle: {device.model}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Select
                            value={selectedDevice === device.id ? selectedLab : ''}
                            onValueChange={(value) => {
                              setSelectedDevice(device.id)
                              setSelectedLab(value)
                            }}
                          >
                            <SelectTrigger className="w-[200px]">
                              <SelectValue placeholder="Sélectionner un labo" />
                            </SelectTrigger>
                            <SelectContent>
                              {laboratories.map((lab) => (
                                <SelectItem key={lab.id} value={lab.id}>{lab.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            onClick={handleAssignDevice}
                            disabled={loading || selectedDevice !== device.id || !selectedLab}
                            size="sm"
                            variant="default"
                          >
                            <Check className="mr-2 h-4 w-4" />
                            Assigner
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Liste des Appareils Assignés */}
            <Card>
              <CardHeader>
                <CardTitle>Appareils Assignés ({assignedDevices.length})</CardTitle>
                <CardDescription>Appareils déjà assignés à des laboratoires</CardDescription>
              </CardHeader>
              <CardContent>
                {assignedDevices.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Aucun appareil assigné</p>
                ) : (
                  <div className="space-y-3">
                    {assignedDevices.map((device) => (
                      <div
                        key={device.id}
                        className="p-4 border rounded-lg flex items-center justify-between hover:bg-accent"
                      >
                        <div className="flex-1">
                          <p className="font-medium">{device.name || device.serial_number}</p>
                          <p className="text-sm text-muted-foreground">S/N: {device.serial_number}</p>
                          {device.model && <p className="text-sm text-muted-foreground">Modèle: {device.model}</p>}
                          <Badge variant="secondary" className="mt-2">
                            {device.laboratory?.name || 'Laboratoire inconnu'}
                          </Badge>
                        </div>
                        <Button
                          onClick={() => handleUnassignDevice(device.id)}
                          disabled={loading}
                          size="sm"
                          variant="destructive"
                        >
                          <X className="mr-2 h-4 w-4" />
                          Retirer
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Content: Carte des Appareils */}
          <TabsContent value="map">
            <ManufacturerDevicesMap devices={devices} />
          </TabsContent>

          {/* Tab Content: Codes d'Accès Temporaires */}
          <TabsContent value="access-codes">
            <ManufacturerAccessCodes user={user} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
