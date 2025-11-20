'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import { LabManufacturerAccess } from './lab-manufacturer-access'

type Profile = Database['public']['Tables']['profiles']['Row']
type Laboratory = Database['public']['Tables']['laboratories']['Row']
type LaboratoryInvite = Database['public']['Tables']['laboratory_invites']['Row']

interface UserLaboratory {
  user_id: string
  laboratory_id: string
  is_admin: boolean
  created_at: string
  profile?: {
    full_name: string | null
    email: string
  }
}

interface MyLabPageContentProps {
  user: User
  profile: Profile | null
  laboratory: Laboratory | null
  members: UserLaboratory[]
  inviteCodes: LaboratoryInvite[]
  isAdmin: boolean
}

export function MyLabPageContent({
  user,
  profile,
  laboratory,
  members: initialMembers,
  inviteCodes: initialInviteCodes,
  isAdmin
}: MyLabPageContentProps) {
  const [members, setMembers] = useState(initialMembers)
  const [inviteCodes, setInviteCodes] = useState(initialInviteCodes)
  const [editingLab, setEditingLab] = useState(false)
  const [labName, setLabName] = useState(laboratory?.name || '')
  const [labDescription, setLabDescription] = useState(laboratory?.description || '')
  const [creatingCode, setCreatingCode] = useState(false)
  const [newCodeMaxUses, setNewCodeMaxUses] = useState<number | null>(null)
  const [newCodeExpiry, setNewCodeExpiry] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  const generateInviteCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  const handleUpdateLab = async () => {
    if (!laboratory || !isAdmin) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('laboratories')
        .update({
          name: labName,
          description: labDescription,
          updated_at: new Date().toISOString()
        })
        .eq('id', laboratory.id)

      if (error) throw error

      setMessage({ type: 'success', text: 'Laboratoire mis à jour avec succès' })
      setEditingLab(false)
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateInviteCode = async () => {
    if (!laboratory || !isAdmin) return

    setLoading(true)
    setMessage(null)

    try {
      const code = generateInviteCode()
      const { data, error } = await supabase
        .from('laboratory_invites')
        .insert({
          laboratory_id: laboratory.id,
          code,
          created_by: user.id,
          is_active: true,
          max_uses: newCodeMaxUses,
          expires_at: newCodeExpiry || null
        })
        .select()
        .single()

      if (error) throw error

      setInviteCodes([data, ...inviteCodes])
      setMessage({ type: 'success', text: `Code créé: ${code}` })
      setCreatingCode(false)
      setNewCodeMaxUses(null)
      setNewCodeExpiry('')
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleCodeStatus = async (codeId: string, currentStatus: boolean) => {
    if (!isAdmin) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('laboratory_invites')
        .update({ is_active: !currentStatus })
        .eq('id', codeId)

      if (error) throw error

      setInviteCodes(inviteCodes.map(c =>
        c.id === codeId ? { ...c, is_active: !currentStatus } : c
      ))
      setMessage({ type: 'success', text: 'Statut du code mis à jour' })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleMemberAdmin = async (memberId: string, currentIsAdmin: boolean) => {
    if (!isAdmin || !laboratory) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('user_laboratories')
        .update({ is_admin: !currentIsAdmin })
        .eq('user_id', memberId)
        .eq('laboratory_id', laboratory.id)

      if (error) throw error

      setMembers(members.map(m =>
        m.user_id === memberId ? { ...m, is_admin: !currentIsAdmin } : m
      ))
      setMessage({
        type: 'success',
        text: currentIsAdmin ? 'Membre rétrogradé' : 'Membre promu administrateur'
      })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    if (!isAdmin || !laboratory || memberId === user.id) return

    if (!confirm('Êtes-vous sûr de vouloir retirer ce membre du laboratoire ?')) return

    setLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('user_laboratories')
        .delete()
        .eq('user_id', memberId)
        .eq('laboratory_id', laboratory.id)

      if (error) throw error

      setMembers(members.filter(m => m.user_id !== memberId))
      setMessage({ type: 'success', text: 'Membre retiré du laboratoire' })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteLaboratory = async () => {
    if (!isAdmin || !laboratory) return

    setLoading(true)
    setMessage(null)

    try {
      // Supprimer tous les membres d'abord
      const { error: membersError } = await supabase
        .from('user_laboratories')
        .delete()
        .eq('laboratory_id', laboratory.id)

      if (membersError) throw membersError

      // Supprimer tous les codes d'invitation
      const { error: invitesError } = await supabase
        .from('laboratory_invites')
        .delete()
        .eq('laboratory_id', laboratory.id)

      if (invitesError) throw invitesError

      // Désassigner tous les appareils du labo (ne pas les supprimer)
      const { error: devicesError } = await supabase
        .from('devices')
        .update({ laboratory_id: null })
        .eq('laboratory_id', laboratory.id)

      if (devicesError) throw devicesError

      // Supprimer le laboratoire
      const { error: labError } = await supabase
        .from('laboratories')
        .delete()
        .eq('id', laboratory.id)

      if (labError) throw labError

      setMessage({ type: 'success', text: 'Laboratoire supprimé avec succès' })

      // Rediriger vers la page d'accueil après 2 secondes
      setTimeout(() => {
        router.push('/join-lab')
      }, 2000)

    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
      setShowDeleteConfirm(false)
    } finally {
      setLoading(false)
    }
  }

  if (!laboratory) {
    return (
      <DashboardLayout user={user} profile={profile} currentPage="my-lab">
        <div className="p-8">
          <Card>
            <CardHeader>
              <CardTitle>Aucun Laboratoire</CardTitle>
              <CardDescription>
                Vous n'êtes membre d'aucun laboratoire. Veuillez créer un laboratoire ou rejoindre un laboratoire existant.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout user={user} profile={profile} currentPage="my-lab">
      <div className="p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Mon Laboratoire</h2>
          <p className="text-gray-600 mt-1">Gestion de votre laboratoire et de votre équipe</p>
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

        {/* Laboratory Info */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Informations du Laboratoire</CardTitle>
                <CardDescription>Détails de votre laboratoire</CardDescription>
              </div>
              {isAdmin && !editingLab && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingLab(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Supprimer
                  </button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {editingLab ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom du laboratoire
                  </label>
                  <input
                    type="text"
                    value={labName}
                    onChange={(e) => setLabName(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={labDescription}
                    onChange={(e) => setLabDescription(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleUpdateLab}
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                  <button
                    onClick={() => {
                      setEditingLab(false)
                      setLabName(laboratory.name)
                      setLabDescription(laboratory.description || '')
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Nom</p>
                  <p className="text-lg font-medium">{laboratory.name}</p>
                </div>
                {laboratory.description && (
                  <div>
                    <p className="text-sm text-gray-500">Description</p>
                    <p className="text-gray-700">{laboratory.description}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray-500">Créé le</p>
                  <p className="text-gray-700">
                    {new Date(laboratory.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Members */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Membres ({members.length})</CardTitle>
            <CardDescription>Membres de votre laboratoire</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {members.map((member) => (
                <div
                  key={member.user_id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                      {member.profile?.full_name?.[0] || member.profile?.email[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium">{member.profile?.full_name || 'Sans nom'}</p>
                      <p className="text-sm text-gray-500">{member.profile?.email}</p>
                      <span className={`inline-block mt-1 px-2 py-1 text-xs rounded ${
                        member.is_admin
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {member.is_admin ? 'Administrateur' : 'Membre'}
                      </span>
                    </div>
                  </div>
                  {isAdmin && member.user_id !== user.id && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleToggleMemberAdmin(member.user_id, member.is_admin)}
                        disabled={loading}
                        className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-50 text-sm"
                      >
                        {member.is_admin ? 'Rétrograder' : 'Promouvoir'}
                      </button>
                      <button
                        onClick={() => handleRemoveMember(member.user_id)}
                        disabled={loading}
                        className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded hover:bg-red-100 disabled:opacity-50 text-sm"
                      >
                        Retirer
                      </button>
                    </div>
                  )}
                  {member.user_id === user.id && (
                    <span className="text-sm text-gray-500">Vous</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Invitation Codes */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Codes d'Invitation</CardTitle>
                <CardDescription>Gérez les codes d'accès à votre laboratoire</CardDescription>
              </div>
              {isAdmin && !creatingCode && (
                <button
                  onClick={() => setCreatingCode(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Créer un code
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {creatingCode && (
              <div className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
                <h4 className="font-medium">Nouveau code d'invitation</h4>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre max d'utilisations (optionnel)
                  </label>
                  <input
                    type="number"
                    value={newCodeMaxUses || ''}
                    onChange={(e) => setNewCodeMaxUses(e.target.value ? parseInt(e.target.value) : null)}
                    placeholder="Illimité"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date d'expiration (optionnel)
                  </label>
                  <input
                    type="datetime-local"
                    value={newCodeExpiry}
                    onChange={(e) => setNewCodeExpiry(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleCreateInviteCode}
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Création...' : 'Créer'}
                  </button>
                  <button
                    onClick={() => {
                      setCreatingCode(false)
                      setNewCodeMaxUses(null)
                      setNewCodeExpiry('')
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {inviteCodes.length === 0 ? (
                <p className="text-gray-500 text-center py-4">Aucun code d'invitation</p>
              ) : (
                inviteCodes.map((code) => (
                  <div
                    key={code.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <p className="text-xl font-mono font-bold">{code.code}</p>
                        <span className={`px-2 py-1 text-xs rounded ${
                          code.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {code.is_active ? 'Actif' : 'Inactif'}
                        </span>
                      </div>
                      <div className="mt-2 text-sm text-gray-600 space-y-1">
                        <p>Utilisations: {code.uses || 0}{code.max_uses ? ` / ${code.max_uses}` : ''}</p>
                        {code.expires_at && (
                          <p>Expire le: {new Date(code.expires_at).toLocaleString('fr-FR')}</p>
                        )}
                        <p className="text-xs">Créé le: {new Date(code.created_at).toLocaleString('fr-FR')}</p>
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => handleToggleCodeStatus(code.id, code.is_active)}
                        disabled={loading}
                        className={`px-3 py-1 border rounded hover:opacity-80 disabled:opacity-50 text-sm ${
                          code.is_active
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-green-50 text-green-700 border-green-200'
                        }`}
                      >
                        {code.is_active ? 'Désactiver' : 'Activer'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Manufacturer Access Codes */}
        {isAdmin && (
          <LabManufacturerAccess
            laboratoryId={laboratory.id}
            user={user}
            isAdmin={isAdmin}
          />
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold text-red-600 dark:text-red-400 mb-4">
                ⚠️ Supprimer le laboratoire
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                Êtes-vous absolument sûr de vouloir supprimer le laboratoire <strong>{laboratory.name}</strong> ?
              </p>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4 mb-6">
                <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium mb-2">
                  Cette action est irréversible et entraînera :
                </p>
                <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1 list-disc list-inside">
                  <li>Suppression de tous les membres du laboratoire</li>
                  <li>Suppression de tous les codes d'invitation</li>
                  <li>Désassignation de tous les appareils (ils ne seront pas supprimés)</li>
                  <li>Suppression définitive du laboratoire</li>
                </ul>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleDeleteLaboratory}
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
                >
                  {loading ? 'Suppression...' : 'Oui, supprimer définitivement'}
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
