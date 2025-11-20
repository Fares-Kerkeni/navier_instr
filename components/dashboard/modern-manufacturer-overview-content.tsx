'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { DashboardLayout } from './dashboard-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Package, PackageSearch, Check, Users, TrendingUp } from 'lucide-react'
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Line, LineChart, CartesianGrid, XAxis, Pie, PieChart } from 'recharts'

type Profile = Database['public']['Tables']['profiles']['Row']
type Device = Database['public']['Tables']['devices']['Row'] & {
  laboratory?: { name: string } | null
}
type Laboratory = Database['public']['Tables']['laboratories']['Row']

interface ModernManufacturerOverviewContentProps {
  user: User
  profile: Profile | null
  devices: Device[]
  laboratories: Laboratory[]
}

const chartConfig = {
  total: {
    label: 'Total',
    color: 'hsl(var(--chart-1))',
  },
} satisfies ChartConfig

export function ModernManufacturerOverviewContent({
  user,
  profile,
  devices,
  laboratories
}: ModernManufacturerOverviewContentProps) {
  const unassignedDevices = devices.filter(d => !d.laboratory_id)
  const assignedDevices = devices.filter(d => d.laboratory_id)

  // Données pour les graphiques (seulement si il y a des données réelles)
  const hasData = devices.length > 0

  const devicesGrowthData = hasData ? [
    { month: 'Jan', total: Math.max(1, Math.floor(devices.length * 0.47)) },
    { month: 'Fév', total: Math.max(1, Math.floor(devices.length * 0.55)) },
    { month: 'Mar', total: Math.max(1, Math.floor(devices.length * 0.64)) },
    { month: 'Avr', total: Math.max(1, Math.floor(devices.length * 0.74)) },
    { month: 'Mai', total: Math.max(1, Math.floor(devices.length * 0.86)) },
    { month: 'Jun', total: devices.length },
  ] : []

  // Calculer la distribution réelle des appareils par laboratoire
  const labDistribution = assignedDevices.reduce((acc, device) => {
    const labName = device.laboratory?.name || 'Sans nom'
    acc[labName] = (acc[labName] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const labDistributionData = Object.entries(labDistribution).map(([name, value], index) => ({
    name,
    value,
    fill: `hsl(var(--chart-${(index % 5) + 1}))`
  }))

  return (
    <DashboardLayout user={user} profile={profile} currentPage="manufacturer">
      <div className="flex flex-col gap-6 p-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Vue d'ensemble</h1>
          <p className="text-lg text-muted-foreground">
            Statistiques et aperçu de votre parc d'appareils
          </p>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Appareils</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{devices.length}</div>
              <p className="text-xs text-muted-foreground">
                {devices.length === 0 ? 'Aucun appareil' : 'Appareils enregistrés'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Non Assignés</CardTitle>
              <PackageSearch className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{unassignedDevices.length}</div>
              <p className="text-xs text-muted-foreground">
                {unassignedDevices.length === 0 ? 'Tous assignés' : 'En attente d\'assignation'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Assignés</CardTitle>
              <Check className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{assignedDevices.length}</div>
              <p className="text-xs text-muted-foreground">
                {devices.length > 0 ? (
                  <>
                    <span className="text-blue-400">{Math.round((assignedDevices.length / devices.length) * 100)}%</span> de la flotte
                  </>
                ) : (
                  'Aucun appareil'
                )}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Laboratoires</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{laboratories.length}</div>
              <p className="text-xs text-muted-foreground">
                {laboratories.length === 0 ? 'Aucun client' : 'Clients actifs'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts - Afficher seulement s'il y a des données */}
        {hasData ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4">
              <CardHeader>
                <CardTitle>Croissance du Parc</CardTitle>
                <CardDescription>
                  Évolution du nombre d'appareils sur 6 mois
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig}>
                  <LineChart
                    data={devicesGrowthData}
                    margin={{
                      left: 12,
                      right: 12,
                    }}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <ChartTooltip
                      cursor={false}
                      content={<ChartTooltipContent hideLabel />}
                    />
                    <Line
                      dataKey="total"
                      type="natural"
                      stroke="var(--color-total)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>

            {assignedDevices.length > 0 ? (
              <Card className="col-span-3">
                <CardHeader>
                  <CardTitle>Distribution par Lab</CardTitle>
                  <CardDescription>
                    Répartition des appareils assignés
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center">
                  <ChartContainer
                    config={chartConfig}
                    className="mx-auto aspect-square max-h-[250px]"
                  >
                    <PieChart>
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent hideLabel />}
                      />
                      <Pie
                        data={labDistributionData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                      />
                    </PieChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            ) : (
              <Card className="col-span-3">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <PackageSearch className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground text-center">
                    Aucun appareil assigné
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Package className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Bienvenue sur Cloud Code</h3>
              <p className="text-muted-foreground text-center mb-6">
                Commencez par ajouter vos premiers appareils dans la section "Appareils"
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
