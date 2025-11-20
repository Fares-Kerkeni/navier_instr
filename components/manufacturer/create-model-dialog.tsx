'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { createClient } from '@/lib/supabase/client'

interface CreateModelDialogProps {
  manufacturerId: string
  onSuccess?: () => void
}

export function CreateModelDialog({ manufacturerId, onSuccess }: CreateModelDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    model_name: '',
    description: '',
    hardware_version: '',
    default_firmware_version: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const supabase = createClient()

      const { data, error } = await supabase
        .from('device_models')
        .insert({
          manufacturer_id: manufacturerId,
          model_name: formData.model_name,
          description: formData.description || null,
          hardware_version: formData.hardware_version || null,
          default_firmware_version: formData.default_firmware_version || null,
        })
        .select()
        .single()

      if (error) throw error

      toast({
        title: 'Succès',
        description: `Modèle "${formData.model_name}" créé avec succès`,
      })

      setOpen(false)
      setFormData({
        model_name: '',
        description: '',
        hardware_version: '',
        default_firmware_version: '',
      })

      onSuccess?.()
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Une erreur est survenue',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Nouveau modèle
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Créer un modèle d'appareil</DialogTitle>
            <DialogDescription>
              Ajouter un nouveau type/modèle d'appareil
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="model_name">Nom du modèle *</Label>
              <Input
                id="model_name"
                placeholder="AIRSAMPLER-3000"
                value={formData.model_name}
                onChange={(e) =>
                  setFormData({ ...formData, model_name: e.target.value })
                }
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Appareil de prélèvement d'air professionnel..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="hardware_version">Version matérielle</Label>
              <Input
                id="hardware_version"
                placeholder="HW-1.0"
                value={formData.hardware_version}
                onChange={(e) =>
                  setFormData({ ...formData, hardware_version: e.target.value })
                }
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="default_firmware_version">Firmware par défaut</Label>
              <Input
                id="default_firmware_version"
                placeholder="1.0.0"
                value={formData.default_firmware_version}
                onChange={(e) =>
                  setFormData({ ...formData, default_firmware_version: e.target.value })
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Créer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
