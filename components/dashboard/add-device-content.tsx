'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Package, Plus, AlertCircle, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Profile = Database['public']['Tables']['profiles']['Row']

interface AddDeviceContentProps {
  user: User
  profile: Profile | null
}

export function AddDeviceContent({ user, profile }: AddDeviceContentProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const [formData, setFormData] = useState({
    serial_number: '',
    name: '',
    model: '',
    firmware_version: '',
    description: '',
    latitude: '',
    longitude: ''
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      // Validation
      if (!formData.serial_number || !formData.name) {
        throw new Error('Le numéro de série et le nom sont requis')
      }

      // Vérifier que le numéro de série n'existe pas déjà
      const { data: existing } = await supabase
        .from('devices')
        .select('id')
        .eq('serial_number', formData.serial_number)
        .single()

      if (existing) {
        throw new Error('Un appareil avec ce numéro de série existe déjà')
      }

      // Créer l'appareil sans laboratory_id (non assigné)
      const deviceData: any = {
        serial_number: formData.serial_number,
        name: formData.name,
        model: formData.model || null,
        firmware_version: formData.firmware_version || null,
        description: formData.description || null,
        status: 'offline', // Par défaut offline jusqu'à connexion MQTT
        manufacturer_id: user.id, // Le constructeur qui l'a créé
        // laboratory_id est null = non assigné
      }

      // Ajouter les coordonnées GPS si fournies
      if (formData.latitude && formData.longitude) {
        const lat = parseFloat(formData.latitude)
        const lng = parseFloat(formData.longitude)
        if (!isNaN(lat) && !isNaN(lng)) {
          deviceData.latitude = lat
          deviceData.longitude = lng
        }
      }

      const { error } = await supabase
        .from('devices')
        .insert([deviceData])

      if (error) throw error

      setMessage({
        type: 'success',
        text: 'Appareil ajouté avec succès ! Il est maintenant disponible pour être réclamé par un laboratoire.'
      })

      // Réinitialiser le formulaire
      setFormData({
        serial_number: '',
        name: '',
        model: '',
        firmware_version: '',
        description: '',
        latitude: '',
        longitude: ''
      })

      // Rediriger après 2 secondes
      setTimeout(() => {
        router.push('/dashboard/manufacturer/devices')
      }, 2000)

    } catch (err: any) {
      console.error('Erreur ajout appareil:', err)
      setMessage({ type: 'error', text: err.message || 'Erreur lors de l\'ajout de l\'appareil' })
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
            <h1 className="text-4xl font-bold tracking-tight">Ajouter un Appareil</h1>
            <p className="text-lg text-muted-foreground">
              Créez un nouvel appareil qui pourra être réclamé par un laboratoire
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Package className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        {/* Formulaire */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Informations de l'appareil
            </CardTitle>
            <CardDescription>
              Remplissez les informations de base. L'appareil sera non assigné jusqu'à ce qu'un laboratoire le réclame.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Messages */}
              {message && (
                <Alert className={message.type === 'success' ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}>
                  {message.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-green-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-400" />
                  )}
                  <AlertDescription className={message.type === 'success' ? 'text-green-400' : 'text-red-400'}>
                    {message.text}
                  </AlertDescription>
                </Alert>
              )}

              {/* Numéro de série - REQUIS */}
              <div className="space-y-2">
                <Label htmlFor="serial_number" className="text-sm font-medium">
                  Numéro de série <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="serial_number"
                  name="serial_number"
                  value={formData.serial_number}
                  onChange={handleChange}
                  placeholder="Ex: SN123456789"
                  required
                  className="bg-background"
                />
                <p className="text-xs text-muted-foreground">
                  Identifiant unique de l'appareil
                </p>
              </div>

              {/* Nom - REQUIS */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">
                  Nom de l'appareil <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ex: Capteur de température"
                  required
                  className="bg-background"
                />
              </div>

              {/* Modèle */}
              <div className="space-y-2">
                <Label htmlFor="model" className="text-sm font-medium">
                  Modèle
                </Label>
                <Input
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  placeholder="Ex: TempSensor Pro X1"
                  className="bg-background"
                />
              </div>

              {/* Version firmware */}
              <div className="space-y-2">
                <Label htmlFor="firmware_version" className="text-sm font-medium">
                  Version du firmware
                </Label>
                <Input
                  id="firmware_version"
                  name="firmware_version"
                  value={formData.firmware_version}
                  onChange={handleChange}
                  placeholder="Ex: 1.0.0"
                  className="bg-background"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium">
                  Description
                </Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Description détaillée de l'appareil..."
                  rows={4}
                  className="bg-background"
                />
              </div>

              {/* Coordonnées GPS */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="latitude" className="text-sm font-medium">
                    Latitude
                  </Label>
                  <Input
                    id="latitude"
                    name="latitude"
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={handleChange}
                    placeholder="Ex: 48.8566"
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude" className="text-sm font-medium">
                    Longitude
                  </Label>
                  <Input
                    id="longitude"
                    name="longitude"
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={handleChange}
                    placeholder="Ex: 2.3522"
                    className="bg-background"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Les coordonnées GPS permettent de localiser l'appareil sur la carte
              </p>

              {/* Boutons */}
              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Ajout en cours...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Ajouter l'appareil
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/dashboard/manufacturer/devices')}
                >
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
