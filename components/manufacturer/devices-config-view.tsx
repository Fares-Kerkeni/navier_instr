'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Search, Download, CheckCircle2, AlertCircle } from 'lucide-react'
import { DeviceWithConfig } from '@/lib/types/config.types'
import Link from 'next/link'

interface DevicesConfigViewProps {
  devices: DeviceWithConfig[]
  availableModels: string[]
  manufacturerId: string
}

export function DevicesConfigView({
  devices,
  availableModels,
  manufacturerId,
}: DevicesConfigViewProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedModel, setSelectedModel] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  // Filtrer les appareils
  const filteredDevices = devices.filter((device) => {
    const matchesSearch =
      device.serial_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.model_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (device.location_name?.toLowerCase() || '').includes(searchQuery.toLowerCase())

    const matchesModel = selectedModel === 'all' || device.model_name === selectedModel

    return matchesSearch && matchesModel
  })

  // Pagination
  const totalPages = Math.ceil(filteredDevices.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedDevices = filteredDevices.slice(startIndex, endIndex)

  // Reset à la page 1 quand on change les filtres
  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const handleModelChange = (value: string) => {
    setSelectedModel(value)
    setCurrentPage(1)
  }

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(Number(value))
    setCurrentPage(1)
  }

  // Statistiques
  const totalDevices = devices.length
  const devicesWithConfig = devices.filter(d => d.current_config_version_id).length
  const devicesWithoutConfig = totalDevices - devicesWithConfig

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total d'appareils</CardDescription>
            <CardTitle className="text-3xl">{totalDevices}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Avec configuration</CardDescription>
            <CardTitle className="text-3xl text-green-600">{devicesWithConfig}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Sans configuration</CardDescription>
            <CardTitle className="text-3xl text-orange-600">{devicesWithoutConfig}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filtres */}
      <Card>
        <CardHeader>
          <CardTitle>Filtrer les appareils</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher par numéro de série, modèle ou emplacement..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="w-64">
              <Select value={selectedModel} onValueChange={handleModelChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Tous les modèles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les modèles</SelectItem>
                  {availableModels.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{filteredDevices.length} appareil(s) trouvé(s)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Afficher:</span>
              <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">par page</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tableau des appareils */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Liste des appareils</CardTitle>
            <Link href="/dashboard/manufacturer/configurations/assign">
              <Button>Assigner des configurations</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {filteredDevices.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Aucun appareil trouvé</p>
            </div>
          ) : (
            <>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Numéro de série</TableHead>
                      <TableHead>Modèle</TableHead>
                      <TableHead>Emplacement</TableHead>
                      <TableHead>Configuration actuelle</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedDevices.map((device) => (
                    <TableRow key={device.device_id}>
                      <TableCell className="font-medium">
                        {device.serial_number}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{device.model_name}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground">
                          {device.location_name || '-'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {device.current_config_version_id ? (
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            <span className="font-medium">v{device.config_version}</span>
                            {device.config_version_name && (
                              <span className="text-sm text-muted-foreground">
                                ({device.config_version_name})
                              </span>
                            )}
                            {device.is_stable && (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 ml-2">
                                Stable
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-orange-600">
                            <AlertCircle className="h-4 w-4" />
                            <span>Aucune</span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {device.current_config_version_id && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              window.open(
                                `/api/config/download/${device.current_config_version_id}`,
                                '_blank'
                              )
                            }}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Affichage de {startIndex + 1} à {Math.min(endIndex, filteredDevices.length)} sur {filteredDevices.length} appareils
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Précédent
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                        // Afficher seulement quelques pages autour de la page actuelle
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <Button
                              key={page}
                              variant={currentPage === page ? 'default' : 'outline'}
                              size="sm"
                              className="w-10"
                              onClick={() => setCurrentPage(page)}
                            >
                              {page}
                            </Button>
                          )
                        } else if (page === currentPage - 2 || page === currentPage + 2) {
                          return <span key={page} className="px-2">...</span>
                        }
                        return null
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Suivant
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
