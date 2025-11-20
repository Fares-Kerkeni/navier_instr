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
import { Switch } from '@/components/ui/switch'
import { Upload, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { validateVersion } from '@/lib/types/config.types'

interface UploadConfigDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  modelName: string
  manufacturerId: string
  onSuccess?: () => void
}

export function UploadConfigDialog({
  open,
  onOpenChange,
  modelName,
  manufacturerId,
  onSuccess
}: UploadConfigDialogProps) {
  const [loading, setLoading] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    version: '',
    version_name: '',
    description: '',
    changelog: '',
    is_stable: false,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!file) {
      toast({
        title: 'Erreur',
        description: 'Veuillez sélectionner un fichier',
        variant: 'destructive',
      })
      return
    }

    if (!validateVersion(formData.version)) {
      toast({
        title: 'Version invalide',
        description: 'Le format de version doit être X.Y.Z (ex: 1.0.0)',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)

    try {
      const uploadFormData = new FormData()
      uploadFormData.append('file', file)
      uploadFormData.append('model_name', modelName)
      uploadFormData.append('manufacturer_id', manufacturerId)
      uploadFormData.append('version', formData.version)
      uploadFormData.append('version_name', formData.version_name)
      uploadFormData.append('description', formData.description)
      uploadFormData.append('changelog', formData.changelog)
      uploadFormData.append('is_stable', formData.is_stable.toString())

      const response = await fetch('/api/config/upload', {
        method: 'POST',
        body: uploadFormData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de l\'upload')
      }

      toast({
        title: 'Succès',
        description: `Configuration v${formData.version} uploadée avec succès`,
      })

      onOpenChange(false)
      setFormData({
        version: '',
        version_name: '',
        description: '',
        changelog: '',
        is_stable: false,
      })
      setFile(null)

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Uploader une configuration</DialogTitle>
            <DialogDescription>
              Ajouter un fichier de configuration .bin pour le modèle {modelName}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Fichier */}
            <div className="grid gap-2">
              <Label htmlFor="file">Fichier de configuration *</Label>
              <Input
                id="file"
                type="file"
                accept=".bin,application/octet-stream"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
              {file && (
                <p className="text-sm text-muted-foreground">
                  {file.name} ({(file.size / 1024).toFixed(2)} KB)
                </p>
              )}
            </div>

            {/* Version */}
            <div className="grid gap-2">
              <Label htmlFor="version">Version *</Label>
              <Input
                id="version"
                placeholder="1.0.0"
                value={formData.version}
                onChange={(e) =>
                  setFormData({ ...formData, version: e.target.value })
                }
                required
              />
              <p className="text-xs text-muted-foreground">
                Format: X.Y.Z (ex: 1.0.0, 2.1.3)
              </p>
            </div>

            {/* Nom de version */}
            <div className="grid gap-2">
              <Label htmlFor="version_name">Nom de version</Label>
              <Input
                id="version_name"
                placeholder="Configuration Production Hiver 2024"
                value={formData.version_name}
                onChange={(e) =>
                  setFormData({ ...formData, version_name: e.target.value })
                }
              />
            </div>

            {/* Description */}
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Description de cette version..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
            </div>

            {/* Changelog */}
            <div className="grid gap-2">
              <Label htmlFor="changelog">Notes de version</Label>
              <Textarea
                id="changelog"
                placeholder="- Nouvelle fonctionnalité X&#10;- Correction bug Y&#10;- Amélioration performance Z"
                value={formData.changelog}
                onChange={(e) =>
                  setFormData({ ...formData, changelog: e.target.value })
                }
                rows={4}
              />
            </div>

            {/* Version stable */}
            <div className="flex items-center space-x-2">
              <Switch
                id="is_stable"
                checked={formData.is_stable}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_stable: checked })
                }
              />
              <Label htmlFor="is_stable" className="cursor-pointer">
                Marquer comme version stable/production
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Uploader
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
