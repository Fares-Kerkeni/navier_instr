'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row']

interface DeviceManagementPageContentProps {
  user: User
  profile: Profile | null
  availableDevices: Device[]
  importedDevices: Device[]
  isAdmin: boolean
  laboratoryId: string | null
}

export function DeviceManagementPageContent({
  user,
  profile,
  availableDevices: initialAvailable,
  importedDevices: initialImported,
  isAdmin,
  laboratoryId
}: DeviceManagementPageContentProps) {
  const [availableDevices, setAvailableDevices] = useState(initialAvailable)
  const [importedDevices, setImportedDevices] = useState(initialImported)
  const [selectedAvailable, setSelectedAvailable] = useState<Set<string>>(new Set())
  const [selectedImported, setSelectedImported] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const supabase = createClient()

  const toggleAvailableSelection = (deviceId: string) => {
    const newSelected = new Set(selectedAvailable)
    if (newSelected.has(deviceId)) {
      newSelected.delete(deviceId)
    } else {
      newSelected.add(deviceId)
    }
    setSelectedAvailable(newSelected)
  }

  const toggleImportedSelection = (deviceId: string) => {
    const newSelected = new Set(selectedImported)
    if (newSelected.has(deviceId)) {
      newSelected.delete(deviceId)
    } else {
      newSelected.add(deviceId)
    }
    setSelectedImported(newSelected)
  }

  const selectAllAvailable = () => {
    if (selectedAvailable.size === availableDevices.length) {
      setSelectedAvailable(new Set())
    } else {
      setSelectedAvailable(new Set(availableDevices.map(d => d.id)))
    }
  }

  const selectAllImported = () => {
    if (selectedImported.size === importedDevices.length) {
      setSelectedImported(new Set())
    } else {
      setSelectedImported(new Set(importedDevices.map(d => d.id)))
    }
  }

  const handleImportDevices = async () => {
    if (!isAdmin || !laboratoryId || selectedAvailable.size === 0) return

    setLoading(true)
    setMessage(null)

    try {
      const deviceIds = Array.from(selectedAvailable)
      const { error } = await supabase
        .from('devices')
        .update({
          laboratory_id: laboratoryId,
          updated_at: new Date().toISOString()
        })
        .in('id', deviceIds)

      if (error) throw error

      // Move devices from available to imported
      const devicesToMove = availableDevices.filter(d => deviceIds.includes(d.id))
      setImportedDevices([
        ...devicesToMove.map(d => ({ ...d, laboratory_id: laboratoryId })),
        ...importedDevices
      ])
      setAvailableDevices(availableDevices.filter(d => !deviceIds.includes(d.id)))
      setSelectedAvailable(new Set())

      setMessage({
        type: 'success',
        text: `${deviceIds.length} appareil(s) importé(s) avec succès`
      })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleExportDevices = async () => {
    if (!isAdmin || selectedImported.size === 0) return

    if (!confirm(`Êtes-vous sûr de vouloir retourner ${selectedImported.size} appareil(s) au constructeur ?`)) {
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const deviceIds = Array.from(selectedImported)
      const { error } = await supabase
        .from('devices')
        .update({
          laboratory_id: null,
          updated_at: new Date().toISOString()
        })
        .in('id', deviceIds)

      if (error) throw error

      // Move devices from imported to available
      const devicesToMove = importedDevices.filter(d => deviceIds.includes(d.id))
      setAvailableDevices([
        ...devicesToMove.map(d => ({ ...d, laboratory_id: null })),
        ...availableDevices
      ])
      setImportedDevices(importedDevices.filter(d => !deviceIds.includes(d.id)))
      setSelectedImported(new Set())

      setMessage({
        type: 'success',
        text: `${deviceIds.length} appareil(s) retourné(s) avec succès`
      })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'offline': return 'bg-gray-100 text-gray-800'
      case 'maintenance': return 'bg-orange-100 text-orange-800'
      case 'error': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active': return 'Actif'
      case 'offline': return 'Hors ligne'
      case 'maintenance': return 'Maintenance'
      case 'error': return 'Erreur'
      default: return status
    }
  }

  if (!isAdmin) {
    return (
      <DashboardLayout user={user} profile={profile} currentPage="devices">
        <div className="p-8">
          <Card>
            <CardHeader>
              <CardTitle>Accès Refusé</CardTitle>
              <CardDescription>
                Seuls les administrateurs du laboratoire peuvent gérer les appareils.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  if (!laboratoryId) {
    return (
      <DashboardLayout user={user} profile={profile} currentPage="devices">
        <div className="p-8">
          <Card>
            <CardHeader>
              <CardTitle>Aucun Laboratoire</CardTitle>
              <CardDescription>
                Vous devez faire partie d'un laboratoire pour gérer les appareils.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="devices">
      <div className="p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Gestion des Appareils</h2>
          <p className="text-gray-600 mt-1">Importez ou exportez des appareils dans votre parc</p>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {message.text}
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader>
              <CardDescription>Appareils Importés</CardDescription>
              <CardTitle className="text-3xl text-blue-600">{importedDevices.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-l-4 border-l-gray-500">
            <CardHeader>
              <CardDescription>Appareils Disponibles</CardDescription>
              <CardTitle className="text-3xl text-gray-600">{availableDevices.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardHeader>
              <CardDescription>Appareils Actifs</CardDescription>
              <CardTitle className="text-3xl text-green-600">
                {importedDevices.filter(d => d.status === 'active').length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Imported Devices */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Appareils de Mon Laboratoire ({importedDevices.length})</CardTitle>
                <CardDescription>Appareils actuellement dans votre parc</CardDescription>
              </div>
              {selectedImported.size > 0 && (
                <button
                  onClick={handleExportDevices}
                  disabled={loading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? 'Export en cours...' : `Retourner (${selectedImported.size})`}
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {importedDevices.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                Aucun appareil importé. Sélectionnez des appareils disponibles ci-dessous pour les importer.
              </p>
            ) : (
              <>
                <div className="mb-4">
                  <button
                    onClick={selectAllImported}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    {selectedImported.size === importedDevices.length ? 'Tout désélectionner' : 'Tout sélectionner'}
                  </button>
                </div>
                <div className="space-y-2">
                  {importedDevices.map((device) => (
                    <div
                      key={device.id}
                      onClick={() => toggleImportedSelection(device.id)}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedImported.has(device.id)
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={selectedImported.has(device.id)}
                              onChange={() => {}}
                              className="w-4 h-4"
                            />
                            <div>
                              <p className="font-medium">{device.name || `Appareil ${device.serial_number}`}</p>
                              <p className="text-sm text-gray-500">S/N: {device.serial_number}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={`px-2 py-1 text-xs rounded ${getStatusColor(device.status)}`}>
                            {getStatusLabel(device.status)}
                          </span>
                          {device.location && (
                            <span className="text-sm text-gray-500">📍 Localisé</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Available Devices */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Appareils Disponibles ({availableDevices.length})</CardTitle>
                <CardDescription>Appareils du constructeur disponibles à l'import</CardDescription>
              </div>
              {selectedAvailable.size > 0 && (
                <button
                  onClick={handleImportDevices}
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Import en cours...' : `Importer (${selectedAvailable.size})`}
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {availableDevices.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                Aucun appareil disponible pour le moment.
              </p>
            ) : (
              <>
                <div className="mb-4">
                  <button
                    onClick={selectAllAvailable}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    {selectedAvailable.size === availableDevices.length ? 'Tout désélectionner' : 'Tout sélectionner'}
                  </button>
                </div>
                <div className="space-y-2">
                  {availableDevices.map((device) => (
                    <div
                      key={device.id}
                      onClick={() => toggleAvailableSelection(device.id)}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedAvailable.has(device.id)
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={selectedAvailable.has(device.id)}
                              onChange={() => {}}
                              className="w-4 h-4"
                            />
                            <div>
                              <p className="font-medium">{device.name || `Appareil ${device.serial_number}`}</p>
                              <p className="text-sm text-gray-500">S/N: {device.serial_number}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={`px-2 py-1 text-xs rounded ${getStatusColor(device.status)}`}>
                            {getStatusLabel(device.status)}
                          </span>
                          {device.location && (
                            <span className="text-sm text-gray-500">📍 Localisé</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
