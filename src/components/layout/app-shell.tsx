import {
  CalendarDays,
  ChevronDown,
  ListTodo,
  LogOut,
  Settings,
  SunMedium,
  Target,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { FirebaseBanner } from '@/components/common/firebase-banner'
import { LogoMark } from '@/components/common/logo-mark'
import { WeekStrip } from '@/components/common/week-strip'
import { ThemeModeToggle } from '@/components/settings/theme-mode-toggle'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/auth-context'
import { signOutUser } from '@/services/auth-service'
import { cn } from '@/lib/utils'

const navigationItems = [
  { to: '/today', label: 'Summary', icon: SunMedium },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/trackers', label: 'Trackers', icon: ListTodo },
  { to: '/history', label: 'History', icon: CalendarDays },
]

const pageTitles: Record<string, { kicker: string; title: string; description: string }> = {
  '/today': {
    kicker: 'Summary',
    title: 'Activity',
    description: 'Close your daily goals, check off monthly targets, and keep your streak alive.',
  },
  '/goals': {
    kicker: 'Monthly Goals',
    title: 'Goals & Accountability',
    description: 'Track your monthly goals and monitor each other’s progress in Accountability.',
  },
  '/trackers': {
    kicker: 'Habit Studio',
    title: 'Daily Trackers',
    description: 'Customize the daily signals and sections that power your rings.',
  },
  '/history': {
    kicker: 'Trends & Calendar',
    title: 'History',
    description: 'Explore score trends or tap a day on the activity calendar to inspect your activity.',
  },
  '/settings': {
    kicker: 'Preferences',
    title: 'Settings',
    description: 'Choose your accent atmosphere and manage your profile.',
  },
}

function getUserInitials(displayName: string) {
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return initials || 'D'
}

export function AppShell() {
  const { pathname } = useLocation()
  const { profile, user } = useAuth()
  const navigate = useNavigate()

  const pageMeta = pathname.startsWith('/history/')
    ? {
        kicker: 'Daily breakdown',
        title: 'Day Summary',
        description: 'Review every logged daily goal and monthly check-in.',
      }
    : pageTitles[pathname] ?? pageTitles['/today']

  const displayName = profile?.displayName || user?.displayName || 'DAIL member'
  const accountEmail = profile?.email || user?.email || ''
  const profilePhotoUrl = user?.photoURL || null
  const userInitials = getUserInitials(displayName)
  const showWeekStrip = pathname !== '/goals'

  async function handleSignOut() {
    try {
      await signOutUser()
      toast.success('Signed out')
      navigate('/signin', { replace: true })
    } catch {
      toast.error('Could not sign out right now.')
    }
  }

  return (
    <div className="app-frame">
      <div className="shell-layout">
        <aside className="shell-sidebar">
          <div className="space-y-8">
            <LogoMark />
            <nav className="space-y-1.5">
              {navigationItems.map((item) => (
                <NavLink key={item.to} to={item.to} className="block">
                  {({ isActive }) => (
                    <div
                      className={cn(
                        'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-muted-foreground transition active:scale-[0.98]',
                        isActive
                          ? 'bg-muted/60 text-foreground shadow-inner'
                          : 'hover:bg-accent hover:text-foreground',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-8 items-center justify-center rounded-xl transition',
                          isActive
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted/60 text-muted-foreground',
                        )}
                      >
                        <item.icon className="size-4" />
                      </span>
                      <span className="flex-1">{item.label}</span>
                    </div>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="rounded-2xl border border-border bg-muted/60 p-3.5">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              DAIL Accountability
            </p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Close today&apos;s rings and stay consistent all month.
            </p>
          </div>
        </aside>

        <div className="shell-main">
          <header className="space-y-4 border-b border-border pb-5">
            <div className="flex items-center justify-between gap-4 lg:justify-end">
              <LogoMark className="lg:hidden" />

              <div className="flex items-center gap-2">
                <ThemeModeToggle />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      aria-label="Open account menu"
                      className="flex items-center gap-2.5 rounded-full border border-border bg-muted/60 px-2.5 py-1.5 text-left transition hover:bg-accent"
                      type="button"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/20 text-xs font-bold text-foreground">
                        {profilePhotoUrl ? (
                          <img
                            alt={displayName}
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                            src={profilePhotoUrl}
                          />
                        ) : (
                          userInitials
                        )}
                      </span>
                      <span className="hidden max-w-32 truncate text-xs font-semibold text-foreground sm:inline">
                        {displayName}
                      </span>
                      <ChevronDown className="size-3.5 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60">
                    <DropdownMenuLabel className="space-y-1">
                      <p className="font-semibold text-foreground">{displayName}</p>
                      {accountEmail ? (
                        <p className="truncate text-xs font-normal tracking-normal text-muted-foreground">
                          {accountEmail}
                        </p>
                      ) : null}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/settings')}>
                      <Settings className="mr-2 size-4" />
                      Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="mr-2 size-4" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="section-kicker text-primary">{pageMeta.kicker}</p>
                <h1 className="mt-1 text-3xl font-bold tracking-[-0.04em] sm:text-4xl">
                  {pageMeta.title}
                </h1>
                <p className="mt-1.5 max-w-xl text-xs leading-5 text-muted-foreground sm:text-sm">
                  {pageMeta.description}
                </p>
              </div>
              {showWeekStrip ? (
                <div className="lg:w-[26rem]">
                  <WeekStrip />
                </div>
              ) : null}
            </div>
          </header>

          <FirebaseBanner />

          <main className="flex-1 space-y-5 pb-6">
            <Outlet />
          </main>
        </div>
      </div>

      <nav className="frosted-strip fixed inset-x-3 bottom-3 z-40 px-2 py-2 lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-4 gap-1">
          {navigationItems.map((item) => (
            <NavLink key={item.to} to={item.to} className="block">
              {({ isActive }) => (
                <div
                  className={cn(
                    'flex min-h-12 flex-col items-center justify-center rounded-2xl text-[0.68rem] font-semibold transition active:scale-95',
                    isActive
                      ? 'bg-muted/60 text-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <item.icon className="size-4" />
                  <span className="mt-1">{item.label}</span>
                </div>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
