'use client'

import { User } from '@supabase/supabase-js'
import { Database } from '@/lib/types/database.types'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from '@/lib/context/theme-context'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  Package,
  AlertTriangle,
  BarChart3,
  Building2,
  Settings,
  LogOut,
  Moon,
  Sun,
  Activity,
  Map,
  Key,
  TrendingUp,
  ClipboardList,
  Send,
  PackageSearch,
  ChevronDown,
  ChevronRight,
  Plus,
  FileText,
  Bell,
  FileCode,
  History
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'

type Profile = Database['public']['Tables']['profiles']['Row']

interface NavItem {
  icon: any
  label: string
  href?: string
  path?: string
  badge?: number
  items?: { label: string; href: string; path: string; icon?: any }[]
}

interface ModernSidebarProps {
  user: User
  profile: Profile | null
  currentPage?: string
}

export function ModernSidebar({ user, profile, currentPage }: ModernSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { theme, toggleTheme } = useTheme()

  // États pour les sous-menus
  const [expandedMenus, setExpandedMenus] = useState<string[]>([])

  // États pour les badges
  const [pendingClaims, setPendingClaims] = useState(0)
  const [unacknowledgedAlerts, setUnacknowledgedAlerts] = useState(0)
  const [unassignedDevices, setUnassignedDevices] = useState(0)

  // Charger les badges au montage
  useEffect(() => {
    fetchBadgeCounts()
  }, [profile?.role])

  async function fetchBadgeCounts() {
    if (profile?.role === 'manufacturer') {
      // Compter les demandes en attente
      const { count: claimsCount } = await supabase
        .from('device_claims')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending')

      setPendingClaims(claimsCount || 0)

      // Compter les appareils non assignés
      const { count: devicesCount } = await supabase
        .from('devices')
        .select('*', { count: 'exact', head: true })
        .is('laboratory_id', null)

      setUnassignedDevices(devicesCount || 0)
    } else if (profile?.role === 'laboratory') {
      // Compter les alertes non-acquittées
      const { count: alertsCount } = await supabase
        .from('device_alerts')
        .select('*', { count: 'exact', head: true })
        .eq('is_acknowledged', false)

      setUnacknowledgedAlerts(alertsCount || 0)
    }
  }

  const isActive = (path: string) => {
    if (currentPage) {
      return currentPage === path || pathname.startsWith(`/dashboard/${path}`)
    }
    return pathname === `/dashboard${path === 'dashboard' ? '' : `/${path}`}` || pathname.startsWith(`/dashboard/${path}`)
  }

  const toggleMenu = (label: string) => {
    setExpandedMenus(prev =>
      prev.includes(label)
        ? prev.filter(item => item !== label)
        : [...prev, label]
    )
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const manufacturerNavItems: NavItem[] = [
    {
      icon: TrendingUp,
      label: 'Vue d\'ensemble',
      href: '/dashboard/manufacturer',
      path: 'manufacturer'
    },
    {
      icon: Package,
      label: 'Appareils',
      path: 'manufacturer/devices',
      items: [
        { label: 'Tous les appareils', href: '/dashboard/manufacturer/devices', path: 'manufacturer/devices', icon: Package },
        { label: 'Ajouter un appareil', href: '/dashboard/manufacturer/devices/add', path: 'manufacturer/devices/add', icon: Plus },
        { label: 'Assigner aux labos', href: '/dashboard/manufacturer/assign-devices', path: 'manufacturer/assign-devices', icon: PackageSearch },
      ]
    },
    {
      icon: FileCode,
      label: 'Configurations',
      path: 'manufacturer/configurations',
      items: [
        { label: 'Par modèle', href: '/dashboard/manufacturer/configurations', path: 'manufacturer/configurations', icon: FileCode },
        { label: 'Vue des appareils', href: '/dashboard/manufacturer/devices/configs', path: 'manufacturer/devices/configs', icon: Package },
        { label: 'Assigner configs', href: '/dashboard/manufacturer/configurations/assign', path: 'manufacturer/configurations/assign', icon: Plus },
        { label: 'Déploiements', href: '/dashboard/manufacturer/deployments', path: 'manufacturer/deployments', icon: History },
      ]
    },
    {
      icon: ClipboardList,
      label: 'Demandes',
      href: '/dashboard/manufacturer/claims',
      path: 'manufacturer/claims',
      badge: pendingClaims
    },
    {
      icon: Map,
      label: 'Carte',
      href: '/dashboard/manufacturer/map',
      path: 'manufacturer/map'
    },
    {
      icon: Key,
      label: 'Accès Temporaires',
      href: '/dashboard/manufacturer/access',
      path: 'manufacturer/access'
    },
  ]

  const labNavItems: NavItem[] = [
    {
      icon: LayoutDashboard,
      label: 'Tableau de bord',
      href: '/dashboard',
      path: 'dashboard'
    },
    {
      icon: Package,
      label: 'Appareils',
      path: 'devices',
      items: [
        { label: 'Mes appareils', href: '/dashboard/devices', path: 'devices', icon: Package },
        { label: 'Demander', href: '/dashboard/devices/request', path: 'devices/request', icon: Send },
      ]
    },
    {
      icon: AlertTriangle,
      label: 'Alertes',
      href: '/dashboard/alerts',
      path: 'alerts',
      badge: unacknowledgedAlerts
    },
    {
      icon: Map,
      label: 'Carte',
      href: '/dashboard/map',
      path: 'map'
    },
    {
      icon: BarChart3,
      label: 'Analyses',
      href: '/dashboard/analytics',
      path: 'analytics'
    },
    {
      icon: Building2,
      label: 'Mon Laboratoire',
      href: '/dashboard/my-lab',
      path: 'my-lab'
    },
  ]

  const navItems = profile?.role === 'manufacturer' ? manufacturerNavItems : labNavItems

  return (
    <div className="flex h-screen w-64 flex-col fixed left-0 top-0 border-r bg-card">
      {/* Header */}
      <div className="flex h-16 items-center gap-3 border-b px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
          <Activity className="h-5 w-5 text-white" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          Cloud Code
        </h2>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.path!)
          const isExpanded = expandedMenus.includes(item.label)
          const hasSubmenu = item.items && item.items.length > 0

          return (
            <div key={item.label}>
              {hasSubmenu ? (
                <>
                  {/* Menu avec sous-menu */}
                  <button
                    onClick={() => toggleMenu(item.label)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                      active
                        ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>

                  {/* Sous-menu */}
                  {isExpanded && (
                    <div className="ml-4 mt-1 space-y-1 border-l-2 border-border pl-2">
                      {item.items!.map((subItem) => {
                        const SubIcon = subItem.icon
                        const subActive = isActive(subItem.path)

                        return (
                          <Link
                            key={subItem.path}
                            href={subItem.href}
                            className={cn(
                              "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-all",
                              subActive
                                ? "bg-blue-500/10 text-blue-400"
                                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                            )}
                          >
                            {SubIcon && <SubIcon className="h-3.5 w-3.5" />}
                            {subItem.label}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* Menu simple */
                <Link
                  href={item.href!}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    active
                      ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <Badge
                      variant="destructive"
                      className="h-5 min-w-[20px] px-1.5 text-xs font-bold"
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </Badge>
                  )}
                </Link>
              )}
            </div>
          )
        })}

        {profile?.role === 'admin' && (
          <>
            <Separator className="my-4" />
            <Link
              href="/dashboard/admin"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive('admin')
                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Settings className="h-4 w-4" />
              Administration
            </Link>
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t p-4 space-y-3">
        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          className="w-full justify-start"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="mr-2 h-4 w-4" />
              Mode clair
            </>
          ) : (
            <>
              <Moon className="mr-2 h-4 w-4" />
              Mode sombre
            </>
          )}
        </Button>

        <Separator />

        {/* User Info */}
        <div className="flex items-center gap-3 px-2">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-blue-600 text-white font-semibold">
              {profile?.full_name?.[0] || user.email?.[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {profile?.full_name || user.email}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {profile?.role === 'admin' && 'Administrateur'}
              {profile?.role === 'manufacturer' && 'Constructeur'}
              {profile?.role === 'laboratory' && 'Laboratoire'}
            </p>
          </div>
        </div>

        {/* Logout Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-500/10"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Se déconnecter
        </Button>
      </div>
    </div>
  )
}
