import { ArrowRight, CalendarDays, Sparkles, Target } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ActivityRings } from '@/components/common/activity-rings'
import { FirebaseBanner } from '@/components/common/firebase-banner'
import { InstallAppButton } from '@/components/common/install-app-button'
import { LogoMark } from '@/components/common/logo-mark'
import { ThemeModeToggle } from '@/components/settings/theme-mode-toggle'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth-context'
import { THEME_OPTIONS } from '@/lib/themes'

const featureCards = [
  {
    title: 'Activity Ring Summary',
    body: 'Close your daily goals, monthly goals, and Oluwateniola’s shared ring with tactile one-tap check-ins.',
    icon: Sparkles,
    color: 'hsl(var(--ring-move))',
  },
  {
    title: 'Shared Accountability',
    body: 'Customize your month, organize goals by category, and see live partner progress.',
    icon: Target,
    color: 'hsl(var(--ring-goals))',
  },
  {
    title: 'Ring Calendar History',
    body: 'See every day as a mini activity ring on a paginated monthly calendar and tap to inspect.',
    icon: CalendarDays,
    color: 'hsl(var(--ring-tewa))',
  },
]

export function LandingPage() {
  const { user } = useAuth()

  return (
    <div className="app-frame gap-6 pb-12">
      <header className="flex items-center justify-between gap-3 py-2">
        <LogoMark />
        <div className="flex items-center justify-end gap-2">
          <ThemeModeToggle />
          <InstallAppButton className="hidden sm:inline-flex" variant="outline" />
          <Button asChild size="sm" variant="ghost">
            <Link to={user ? '/today' : '/signin'}>{user ? 'Open app' : 'Sign in'}</Link>
          </Button>
          <Button asChild size="sm">
            <Link to={user ? '/today' : '/signup'}>{user ? 'Summary' : 'Get started'}</Link>
          </Button>
        </div>
      </header>

      <FirebaseBanner />

      <section className="page-header pb-8 pt-4">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-6">
            <p className="theme-chip inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em]">
              <Sparkles className="size-3.5 text-primary" />
              Daily As I Live
            </p>

            <div className="space-y-4">
              <h1 className="max-w-2xl text-balance text-4xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-[3.5rem]">
                Close your daily rings. Keep each other accountable.
              </h1>
              <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
                DAIL brings Apple Fitness–style clarity to your daily habits, monthly
                goals, and shared partner accountability — with ring calendars
                and fast one-tap tracking.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to={user ? '/today' : '/signup'}>
                  {user ? 'Open Summary' : 'Create your account'}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <InstallAppButton size="lg" variant="outline" />
              <Button asChild variant="outline" size="lg">
                <Link to={user ? '/goals' : '/signin'}>
                  {user ? 'Monthly goals' : 'Preview demo'}
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4">
            <div className="section-block space-y-5">
              <div className="flex items-center justify-between">
                <p className="section-kicker">Today&apos;s Rings</p>
                <span className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
                  8.6 / 10
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-6">
                <div className="flex flex-wrap items-center gap-6">
                  <ActivityRings
                    rings={[
                      { id: 'move', progress: 0.86 },
                      { id: 'goals', progress: 0.72 },
                      { id: 'tewa', progress: 0.8 },
                    ]}
                    size={132}
                    strokeWidth={12}
                  />
                  <div className="space-y-2.5">
                    <div>
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        Daily Score
                      </p>
                      <p className="tabular-nums text-xl font-bold" style={{ color: 'hsl(var(--ring-move))' }}>
                        8.6 / 10
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        Monthly Goals
                      </p>
                      <p className="tabular-nums text-xl font-bold" style={{ color: 'hsl(var(--ring-goals))' }}>
                        9 / 12
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        Oluwateniola&apos;s Goals
                      </p>
                      <p className="tabular-nums text-xl font-bold" style={{ color: 'hsl(var(--ring-tewa))' }}>
                        4 / 7
                      </p>
                    </div>
                  </div>
                </div>

                <div className="hidden space-y-2 text-right sm:block">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[0.68rem] font-semibold text-foreground">
                    12d streak
                  </span>
                  <p className="text-xs text-muted-foreground">This month</p>
                </div>
              </div>
            </div>

            <div className="section-block space-y-3">
              <p className="section-kicker">Theme modes</p>
              <div className="grid grid-cols-4 gap-2.5">
                {THEME_OPTIONS.map((theme) => (
                  <div
                    key={theme.name}
                    className="overflow-hidden rounded-lg border p-2"
                    title={theme.name}
                    style={{
                      backgroundColor: `hsl(${theme.preview.background})`,
                      borderColor: `hsl(${theme.preview.border})`,
                    }}
                  >
                    <div
                      className="mb-1.5 h-4 rounded-sm"
                      style={{ backgroundColor: `hsl(${theme.preview.primary})` }}
                    />
                    <div
                      className="mb-1.5 h-2 rounded-sm"
                      style={{ backgroundColor: `hsl(${theme.preview.accent})` }}
                    />
                    <p className="truncate text-[0.62rem] font-semibold text-foreground/85">
                      {theme.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {featureCards.map((feature) => (
          <div key={feature.title} className="section-block space-y-3">
            <div
              className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/60"
              style={{ color: feature.color }}
            >
              <feature.icon className="size-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{feature.title}</h2>
              <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                {feature.body}
              </p>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
