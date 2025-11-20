'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { DeviceList } from './device-list'
import { DeviceMap } from './device-map'

type Profile = Database['public']['Tables']['profiles']['Row']

interface DevicesPageContentProps {
  user: User
  profile: Profile | null
}

// Mêmes données de test
const mockDevices = [
  {
    id: '1',
    name: 'Appareil Paris 01',
    serial_number: 'SN-2024-001',
    status: 'active' as const,
    latitude: 48.8566,
    longitude: 2.3522,
    location: 'Paris, France',
    battery_level: 87,
    last_seen: '2024-11-06T14:45:00Z'
  },
  {
    id: '2',
    name: 'Appareil Lyon 02',
    serial_number: 'SN-2024-002',
    status: 'active' as const,
    latitude: 45.7640,
    longitude: 4.8357,
    location: 'Lyon, France',
    battery_level: 92,
    last_seen: '2024-11-06T14:30:00Z'
  },
  {
    id: '3',
    name: 'Appareil Marseille 03',
    serial_number: 'SN-2024-003',
    status: 'maintenance' as const,
    latitude: 43.2965,
    longitude: 5.3698,
    location: 'Marseille, France',
    battery_level: 45,
    last_seen: '2024-11-06T13:45:00Z'
  },
  {
    id: '4',
    name: 'Appareil Toulouse 04',
    serial_number: 'SN-2024-004',
    status: 'offline' as const,
    latitude: 43.6047,
    longitude: 1.4442,
    location: 'Toulouse, France',
    battery_level: 12,
    last_seen: '2024-11-05T14:45:00Z'
  },
  {
    id: '5',
    name: 'Appareil Nice 05',
    serial_number: 'SN-2024-005',
    status: 'active' as const,
    latitude: 43.7102,
    longitude: 7.2620,
    location: 'Nice, France',
    battery_level: 78,
    last_seen: '2024-11-06T14:35:00Z'
  }
]

export function DevicesPageContent({ user, profile }: DevicesPageContentProps) {
  return (
    <DashboardLayout user={user} profile={profile} currentPage="devices">
      <div className="p-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Gestion des Appareils</h2>
            <p className="text-gray-600 mt-1">Vue complète de tous vos appareils de prélèvement</p>
          </div>
          <a
            href="/dashboard/devices/manage"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Gérer le Parc
          </a>
        </div>

        {/* Carte */}
        <div className="mb-8">
          <DeviceMap devices={mockDevices} />
        </div>

        {/* Liste */}
        <DeviceList devices={mockDevices} />
      </div>
    </DashboardLayout>
  )
}
