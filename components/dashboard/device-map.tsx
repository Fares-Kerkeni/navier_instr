'use client'

import { useEffect, useState, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface Device {
  id: string
  name: string
  status: 'active' | 'offline' | 'maintenance' | 'error'
  latitude: number
  longitude: number
  last_seen?: string
  battery_level?: number
}

interface DeviceMapProps {
  devices: Device[]
}

export function DeviceMap({ devices }: DeviceMapProps) {
  const [mounted, setMounted] = useState(false)
  const mapRef = useRef<any>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !mapContainerRef.current) return

    // Ne créer la carte qu'une seule fois
    if (mapRef.current) return

    // Import dynamique de Leaflet
    import('leaflet').then((L) => {
      // Fix pour les icônes Leaflet
      delete (L.Icon.Default.prototype as any)._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      })

      // Calculer le centre
      const center: [number, number] = devices.length > 0
        ? [
            devices.reduce((sum, d) => sum + d.latitude, 0) / devices.length,
            devices.reduce((sum, d) => sum + d.longitude, 0) / devices.length
          ]
        : [48.8566, 2.3522]

      // Créer la carte
      const map = L.map(mapContainerRef.current!).setView(center, 6)

      // Ajouter les tuiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map)

      // Fonction pour obtenir la couleur selon le statut
      const getMarkerColor = (status: string) => {
        switch (status) {
          case 'active': return '#10b981' // green
          case 'offline': return '#6b7280' // gray
          case 'maintenance': return '#f59e0b' // orange
          case 'error': return '#ef4444' // red
          default: return '#3b82f6' // blue
        }
      }

      // Créer une icône personnalisée
      const createCustomIcon = (color: string) => {
        return L.divIcon({
          className: 'custom-marker',
          html: `<div style="background-color: ${color}; width: 25px; height: 25px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>`,
          iconSize: [25, 25],
          iconAnchor: [12, 12],
        })
      }

      // Ajouter les marqueurs
      devices.forEach((device) => {
        const color = getMarkerColor(device.status)
        const icon = createCustomIcon(color)

        const marker = L.marker([device.latitude, device.longitude], { icon }).addTo(map)

        // Popup avec informations
        const popupContent = `
          <div style="padding: 8px; min-width: 200px;">
            <h3 style="font-weight: bold; font-size: 16px; margin-bottom: 8px;">${device.name}</h3>
            <div style="font-size: 14px; line-height: 1.6;">
              <p>
                <span style="font-weight: 500;">Statut:</span>
                <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background-color: ${color}; color: white; font-size: 12px; margin-left: 4px;">
                  ${device.status}
                </span>
              </p>
              ${device.battery_level ? `<p><span style="font-weight: 500;">Batterie:</span> ${device.battery_level}%</p>` : ''}
              ${device.last_seen ? `<p><span style="font-weight: 500;">Dernière activité:</span> ${new Date(device.last_seen).toLocaleString('fr-FR')}</p>` : ''}
              <p style="font-size: 12px; color: #666; margin-top: 8px;">
                ${device.latitude.toFixed(4)}, ${device.longitude.toFixed(4)}
              </p>
            </div>
          </div>
        `

        marker.bindPopup(popupContent)
      })

      // Si plusieurs appareils, ajuster le zoom pour tous les voir
      if (devices.length > 1) {
        const bounds = L.latLngBounds(devices.map(d => [d.latitude, d.longitude]))
        map.fitBounds(bounds, { padding: [50, 50] })
      }

      mapRef.current = map
    })

    // Cleanup
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [mounted, devices])

  if (!mounted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Carte des Appareils</CardTitle>
          <CardDescription>Localisation de vos appareils en temps réel</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[500px] bg-gray-100 rounded-lg flex items-center justify-center">
            <p className="text-gray-500">Chargement de la carte...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Carte des Appareils</CardTitle>
        <CardDescription>
          {devices.length} appareil{devices.length > 1 ? 's' : ''} localisé{devices.length > 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          ref={mapContainerRef}
          className="h-[500px] rounded-lg overflow-hidden border border-gray-200"
        />

        {/* Légende */}
        <div className="mt-4 flex gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-sm text-gray-600">Actif</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gray-500"></div>
            <span className="text-sm text-gray-600">Hors ligne</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-orange-500"></div>
            <span className="text-sm text-gray-600">Maintenance</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span className="text-sm text-gray-600">Erreur</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
