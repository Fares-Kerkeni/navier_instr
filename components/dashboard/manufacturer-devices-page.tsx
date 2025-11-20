'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { createClient } from '@/lib/supabase/client'
import { Package, PackageCheck, PackageX, Activity, Plus, Settings, Search, ChevronLeft, ChevronRight, Filter } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: {
    id: string
    name: string
  } | null
}

interface ManufacturerDevicesPageProps {
  user: User
  profile: Profile | null
  devices: Device[]
}

export function ManufacturerDevicesPage({ user, profile, devices: initialDevices }: ManufacturerDevicesPageProps) {
  const [devices, setDevices] = useState(initialDevices)
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null)
  const [showConfigDialog, setShowConfigDialog] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Pagination & Search
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [statusFilter, setStatusFilter] = useState<'all' | 'assigned' | 'unassigned' | 'online' | 'offline'>('all')

  // Form states
  const [firmwareVersion, setFirmwareVersion] = useState('')
  const [configuration, setConfiguration] = useState('')

  const router = useRouter()
  const supabase = createClient()

  const stats = {
    total: devices.length,
    assigned: devices.filter(d => d.laboratory_id).length,
    unassigned: devices.filter(d => !d.laboratory_id).length,
    online: devices.filter(d => d.status === 'active').length
  }

  // Filtrage et pagination
  const filteredDevices = useMemo(() => {
    let filtered = devices

    // Filtre de recherche
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(d =>
        d.serial_number.toLowerCase().includes(query) ||
        d.name.toLowerCase().includes(query) ||
        d.model?.toLowerCase().includes(query) ||
        d.laboratory?.name.toLowerCase().includes(query)
      )
    }

    // Filtre de statut
    if (statusFilter === 'assigned') {
      filtered = filtered.filter(d => d.laboratory_id !== null)
    } else if (statusFilter === 'unassigned') {
      filtered = filtered.filter(d => d.laboratory_id === null)
    } else if (statusFilter === 'online') {
      filtered = filtered.filter(d => d.status === 'active')
    } else if (statusFilter === 'offline') {
      filtered = filtered.filter(d => d.status === 'offline')
    }

    return filtered
  }, [devices, searchQuery, statusFilter])

  // Pagination
  const totalPages = Math.ceil(filteredDevices.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedDevices = filteredDevices.slice(startIndex, endIndex)

  // Reset page when filters change
  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const handleFilterChange = (value: string) => {
    setStatusFilter(value as typeof statusFilter)
    setCurrentPage(1)
  }

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(Number(value))
    setCurrentPage(1)
  }

  const handleUpdateConfiguration = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDevice) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('devices')
        .update({
          configuration,
          firmware_version: firmwareVersion,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedDevice.id)

      if (error) throw error

      setDevices(devices.map(d =>
        d.id === selectedDevice.id
          ? { ...d, configuration, firmware_version: firmwareVersion }
          : d
      ))
      setMessage({ type: 'success', text: 'Configuration mise à jour' })
      setShowConfigDialog(false)
      setSelectedDevice(null)
      router.refresh()
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer/devices">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Gestion des Appareils</h1>
            <p className="text-lg text-muted-foreground">
              Gérez vos appareils et leurs configurations
            </p>
          </div>
          <Button
            onClick={() => router.push('/dashboard/manufacturer/devices/add')}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Ajouter un appareil
          </Button>
        </div>

        {message && (
          <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Appareils</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                {stats.total === 0 ? 'Aucun appareil' : 'Appareils enregistrés'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Assignés</CardTitle>
              <PackageCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.assigned}</div>
              <p className="text-xs text-muted-foreground">
                {stats.total > 0 ? `${Math.round((stats.assigned / stats.total) * 100)}% de la flotte` : 'Aucun'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Non Assignés</CardTitle>
              <PackageX className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.unassigned}</div>
              <p className="text-xs text-muted-foreground">
                En attente d'assignation
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En Ligne</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.online}</div>
              <p className="text-xs text-muted-foreground">
                {stats.online > 0 ? 'Appareils actifs' : 'Aucun actif'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Devices List */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4">
              <div>
                <CardTitle>Tous les Appareils</CardTitle>
                <CardDescription>
                  {filteredDevices.length} appareil{filteredDevices.length > 1 ? 's' : ''} trouvé{filteredDevices.length > 1 ? 's' : ''}
                  {searchQuery && ` pour "${searchQuery}"`}
                </CardDescription>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher par N° série, nom, modèle, laboratoire..."
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select value={statusFilter} onValueChange={handleFilterChange}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Filtrer par statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous</SelectItem>
                    <SelectItem value="assigned">Assignés</SelectItem>
                    <SelectItem value="unassigned">Non assignés</SelectItem>
                    <SelectItem value="online">En ligne</SelectItem>
                    <SelectItem value="offline">Hors ligne</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
                  <SelectTrigger className="w-full sm:w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 / page</SelectItem>
                    <SelectItem value="25">25 / page</SelectItem>
                    <SelectItem value="50">50 / page</SelectItem>
                    <SelectItem value="100">100 / page</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredDevices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <Package className="h-16 w-16 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {searchQuery || statusFilter !== 'all'
                    ? 'Aucun appareil ne correspond à vos critères'
                    : 'Aucun appareil enregistré'}
                </p>
                {(searchQuery || statusFilter !== 'all') && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      setSearchQuery('')
                      setStatusFilter('all')
                      setCurrentPage(1)
                    }}
                  >
                    Réinitialiser les filtres
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {/* Table header */}
                <div className="flex items-center gap-3 px-2.5 py-2 text-xs font-medium text-muted-foreground border-b">
                  <div className="w-2" /> {/* Status indicator space */}
                  <div className="min-w-[140px]">Nom</div>
                  <div className="min-w-[140px]">N° Série</div>
                  <div className="min-w-[120px] hidden md:block">Modèle</div>
                  <div className="min-w-[100px] hidden lg:block">Firmware</div>
                  <div className="hidden xl:block">Label</div>
                  <div className="flex-1 text-right pr-10">Statut</div>
                </div>

                {paginatedDevices.map((device) => (
                  <div
                    key={device.id}
                    className="flex items-center gap-3 p-2.5 border border-border rounded-md hover:bg-accent/50 transition-colors text-sm"
                  >
                    {/* Status indicator */}
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      device.status === 'active' ? 'bg-green-500' : 'bg-gray-400'
                    }`} />

                    {/* Device name */}
                    <div className="font-medium min-w-[140px]">{device.name}</div>

                    {/* Serial number */}
                    <div className="text-muted-foreground min-w-[140px]">
                      {device.serial_number}
                    </div>

                    {/* Model */}
                    <div className="text-muted-foreground min-w-[120px] hidden md:block">
                      {device.model || 'N/A'}
                    </div>

                    {/* Firmware */}
                    <div className="text-muted-foreground min-w-[100px] hidden lg:block">
                      {device.firmware_version || 'N/A'}
                    </div>

                    {/* Label */}
                    {device.label && (
                      <Badge variant="outline" className="text-xs hidden xl:flex">
                        {device.label}
                      </Badge>
                    )}

                    {/* Assignment status */}
                    <div className="flex-1 flex items-center justify-end gap-2">
                      {device.laboratory ? (
                        <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-xs">
                          {device.laboratory.name}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Non assigné
                        </Badge>
                      )}

                      {/* Configure button */}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        onClick={() => {
                          setSelectedDevice(device)
                          setFirmwareVersion(device.firmware_version || '')
                          setConfiguration(device.configuration || '')
                          setShowConfigDialog(true)
                        }}
                      >
                        <Settings className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="text-sm text-muted-foreground">
                      Affichage de {startIndex + 1} à {Math.min(endIndex, filteredDevices.length)} sur {filteredDevices.length} appareils
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Précédent
                      </Button>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          // Show first, last, current, and adjacent pages
                          let pageNum
                          if (totalPages <= 5) {
                            pageNum = i + 1
                          } else if (currentPage <= 3) {
                            pageNum = i + 1
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i
                          } else {
                            pageNum = currentPage - 2 + i
                          }

                          return (
                            <Button
                              key={pageNum}
                              variant={currentPage === pageNum ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setCurrentPage(pageNum)}
                              className="w-9 h-9 p-0"
                            >
                              {pageNum}
                            </Button>
                          )
                        })}
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Suivant
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Configuration Dialog */}
        {showConfigDialog && selectedDevice && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1001]">
            <Card className="w-full max-w-md mx-4">
              <CardHeader>
                <CardTitle>Configurer {selectedDevice.name}</CardTitle>
                <CardDescription>Modifiez la configuration de l'appareil</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateConfiguration} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="editFirmwareVersion">Version Firmware</Label>
                    <Input
                      id="editFirmwareVersion"
                      value={firmwareVersion}
                      onChange={(e) => setFirmwareVersion(e.target.value)}
                      placeholder="v1.0.0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="configuration">Configuration (JSON)</Label>
                    <Textarea
                      id="configuration"
                      value={configuration}
                      onChange={(e) => setConfiguration(e.target.value)}
                      rows={6}
                      className="font-mono text-sm"
                      placeholder='{"sampling_rate": 60, "mode": "continuous"}'
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button type="submit" disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700">
                      {loading ? 'Enregistrement...' : 'Enregistrer'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowConfigDialog(false)
                        setSelectedDevice(null)
                      }}
                      className="flex-1"
                    >
                      Annuler
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
