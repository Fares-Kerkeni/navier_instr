'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { Database } from '@/lib/types/database.types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Package, Building2, Activity, MapPin } from 'lucide-react'

type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: { id: string; name: string } | null
  gps?: { latitude: number; longitude: number } | null
}

interface ManufacturerDevicesMapProps {
  devices: Device[]
}

interface DeviceWithPosition extends Device {
  latitude: number
  longitude: number
}

// Composant Map séparé qui ne charge que côté client
function LeafletMap({ devices }: { devices: DeviceWithPosition[] }) {
  const mapRef = useRef<L.Map | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current) return

    // Import dynamique de Leaflet avec le CSS
    Promise.all([
      import('leaflet'),
      import('leaflet/dist/leaflet.css')
    ]).then(([L]) => {
      // Fix pour les icônes Leaflet avec Webpack
      // @ts-ignore
      delete L.Icon.Default.prototype._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      // Nettoyer la carte existante si elle existe
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }

      // Créer la carte
      const newMap = L.map(containerRef.current!, {
        center: [48.8566, 2.3522],
        zoom: 6,
        zoomControl: true
      })

      // Ajouter les tiles dark
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19
      }).addTo(newMap)

      // Ajouter les markers
      devices.forEach((device) => {
        const marker = L.marker([device.latitude, device.longitude])

        // Créer le contenu du popup
        const popupContent = `
          <div class="p-4 min-w-[250px]">
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="font-semibold text-white">${device.name}</h3>
                  <p class="text-sm text-gray-400">${device.serial_number}</p>
                </div>
                <span class="px-2 py-1 text-xs rounded ${device.status === 'active' ? 'bg-blue-600 text-white' : 'bg-gray-600 text-gray-200'}">${device.status}</span>
              </div>
              ${device.laboratory ? `
                <div class="flex items-center gap-2 text-sm">
                  <span class="text-white">${device.laboratory.name}</span>
                </div>
              ` : ''}
              <div class="flex items-center gap-2 text-sm text-gray-400">
                <span>Modèle: ${device.model || 'N/A'}</span>
              </div>
              ${device.status === 'active' ? `
                <div class="flex items-center gap-2 text-xs text-green-400">
                  <div class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  Appareil actif
                </div>
              ` : ''}
            </div>
          </div>
        `

        marker.bindPopup(popupContent)
        marker.addTo(newMap)
      })

      mapRef.current = newMap
    })

    // Cleanup
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [devices])

  return (
    <div
      ref={containerRef}
      className="h-full w-full rounded-lg"
      style={{ height: '600px', width: '100%' }}
    />
  )
}

export function ManufacturerDevicesMap({ devices }: ManufacturerDevicesMapProps) {
  const [filterLab, setFilterLab] = useState<string>('all')
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Filter devices
  const filteredDevices = useMemo(() => {
    if (filterLab === 'all') return devices
    if (filterLab === 'unassigned') return devices.filter(d => !d.laboratory_id)
    return devices.filter(d => d.laboratory_id === filterLab)
  }, [devices, filterLab])

  // Get unique laboratories
  const laboratories = useMemo(() => {
    const labs = new Map<string, string>()
    devices.forEach(device => {
      if (device.laboratory_id && device.laboratory) {
        labs.set(device.laboratory_id, device.laboratory.name)
      }
    })
    return Array.from(labs.entries())
  }, [devices])

  // Utiliser les vraies positions GPS des appareils
  const devicesWithPositions = useMemo(() => {
    return filteredDevices
      .filter(device => device.gps && device.gps.latitude && device.gps.longitude)
      .map((device): DeviceWithPosition => ({
        ...device,
        latitude: device.gps!.latitude,
        longitude: device.gps!.longitude
      }))
  }, [filteredDevices])

  const stats = {
    total: filteredDevices.length,
    laboratories: new Set(filteredDevices.filter(d => d.laboratory_id).map(d => d.laboratory_id)).size,
    active: filteredDevices.filter(d => d.status === 'active').length
  }

  return (
    <div className="space-y-6">
      {/* Filters and Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <Select value={filterLab} onValueChange={setFilterLab}>
              <SelectTrigger>
                <SelectValue placeholder="Tous les laboratoires" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les laboratoires</SelectItem>
                <SelectItem value="unassigned">Non assignés</SelectItem>
                {laboratories.map(([id, name]) => (
                  <SelectItem key={id} value={id}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Appareils</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {filterLab === 'all' ? 'Total' : 'Filtrés'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Laboratoires</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.laboratories}</div>
            <p className="text-xs text-muted-foreground">
              Différents
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actifs</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
            <p className="text-xs text-muted-foreground">
              {stats.active > 0 ? 'En service' : 'Aucun actif'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Map */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Localisation des Appareils
          </CardTitle>
          <CardDescription>
            Carte interactive montrant la position géographique de vos appareils
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative h-[600px] w-full rounded-lg overflow-hidden border border-border">
            {isMounted ? (
              <LeafletMap key={filterLab} devices={devicesWithPositions} />
            ) : (
              <div className="h-full w-full flex items-center justify-center bg-muted">
                <p className="text-muted-foreground">Chargement de la carte...</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Device List */}
      <Card>
        <CardHeader>
          <CardTitle>Liste des Appareils ({filteredDevices.length})</CardTitle>
          <CardDescription>
            Cliquez sur un appareil pour voir sa position sur la carte
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredDevices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Aucun appareil trouvé</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDevices.map((device) => (
                <div
                  key={device.id}
                  className="p-4 border border-border rounded-lg hover:bg-accent transition-colors cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{device.name}</h3>
                        <p className="text-sm text-muted-foreground truncate">{device.serial_number}</p>
                      </div>
                      <Badge variant={device.status === 'active' ? 'default' : 'secondary'}>
                        {device.status}
                      </Badge>
                    </div>

                    {device.laboratory && (
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="text-sm truncate">{device.laboratory.name}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Package className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{device.model || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
