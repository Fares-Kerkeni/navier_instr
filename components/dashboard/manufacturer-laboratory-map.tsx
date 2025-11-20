'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { Database } from '@/lib/types/database.types'

type Laboratory = Database['public']['Tables']['laboratories']['Row']

interface ManufacturerLaboratoryMapProps {
  laboratory: Laboratory
}

function LeafletMap({ laboratory }: { laboratory: Laboratory }) {
  const mapRef = useRef<L.Map | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current || !laboratory.latitude || !laboratory.longitude) return

    import('leaflet').then((L: typeof import('leaflet')) => {
      // Nettoyer la carte existante
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }

      // Créer la nouvelle carte
      const newMap = L.map(containerRef.current!, {
        center: [laboratory.latitude, laboratory.longitude],
        zoom: 13,
        zoomControl: true
      })

      // CartoDB dark tiles - GRATUIT
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19
      }).addTo(newMap)

      // Créer l'icône personnalisée pour le laboratoire
      const labIcon = L.divIcon({
        html: `
          <div style="
            background: rgb(59, 130, 246);
            width: 40px;
            height: 40px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 3px solid white;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <span style="
              transform: rotate(45deg);
              font-size: 20px;
            ">🏢</span>
          </div>
        `,
        className: '',
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -40]
      })

      // Ajouter le marqueur du laboratoire
      const marker = L.marker([laboratory.latitude, laboratory.longitude], {
        icon: labIcon
      })

      const popupContent = `
        <div style="
          min-width: 200px;
          padding: 8px;
          color: white;
        ">
          <h3 style="
            margin: 0 0 8px 0;
            font-size: 16px;
            font-weight: bold;
            color: rgb(96, 165, 250);
          ">${laboratory.name}</h3>
          ${laboratory.description ? `
            <p style="
              margin: 4px 0;
              font-size: 13px;
              opacity: 0.9;
            ">${laboratory.description}</p>
          ` : ''}
          ${laboratory.address ? `
            <p style="
              margin: 4px 0;
              font-size: 12px;
              opacity: 0.8;
            ">📍 ${laboratory.address}</p>
          ` : ''}
          ${laboratory.contact_email ? `
            <p style="
              margin: 4px 0;
              font-size: 12px;
              opacity: 0.8;
            ">✉️ ${laboratory.contact_email}</p>
          ` : ''}
          ${laboratory.contact_phone ? `
            <p style="
              margin: 4px 0;
              font-size: 12px;
              opacity: 0.8;
            ">📞 ${laboratory.contact_phone}</p>
          ` : ''}
        </div>
      `

      marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: 'custom-popup'
      })

      marker.addTo(newMap)

      // Ouvrir automatiquement le popup
      marker.openPopup()

      mapRef.current = newMap
    })

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [laboratory])

  return (
    <div
      ref={containerRef}
      className="leaflet-map-dark rounded-lg overflow-hidden"
      style={{ height: '400px', width: '100%' }}
    />
  )
}

export function ManufacturerLaboratoryMap({ laboratory }: ManufacturerLaboratoryMapProps) {
  if (!laboratory.latitude || !laboratory.longitude) {
    return (
      <div className="flex items-center justify-center h-[400px] bg-muted rounded-lg">
        <p className="text-muted-foreground">Aucune coordonnée GPS disponible</p>
      </div>
    )
  }

  return <LeafletMap laboratory={laboratory} />
}
