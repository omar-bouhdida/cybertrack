import { Check, CircleDashed, Clock3, Target } from 'lucide-react'

interface RoadmapProgressProps {
  total: number
  completed: number
  inProgress: number
  remaining: number
}

export function RoadmapProgress({
  total,
  completed,
  inProgress,
  remaining,
}: RoadmapProgressProps) {
  const completionPercent =
    total > 0 ? Math.round((completed / total) * 100) : 0
  const stats = [
    { label: 'Completed', value: completed, icon: Check, color: 'text-cyan' },
    {
      label: 'In progress',
      value: inProgress,
      icon: Clock3,
      color: 'text-primary',
    },
    {
      label: 'Remaining',
      value: remaining,
      icon: CircleDashed,
      color: 'text-purple',
    },
  ]

  return (
    <section className="mb-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-card">
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:gap-9">
        <div className="flex min-w-[220px] items-center gap-4 lg:w-[32%]">
          <div
            className="relative flex size-[76px] shrink-0 items-center justify-center rounded-full"
            style={{
              background: `conic-gradient(#22d3ee ${completionPercent}%, rgba(148,163,184,0.12) 0)`,
            }}
            aria-label={`${completionPercent}% roadmap complete`}
            role="img"
          >
            <div className="flex size-[62px] flex-col items-center justify-center rounded-full bg-card">
              <span className="text-lg font-semibold leading-none text-white">
                {completionPercent}%
              </span>
              <span className="mt-1 text-[8px] uppercase tracking-wider text-muted-foreground">
                complete
              </span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Target size={14} className="text-cyan" />
              <h2 className="text-[13px] font-semibold text-slate-100">
                Roadmap progress
              </h2>
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {total} missions in your learning plan
            </p>
            <p className="mt-2 text-[9px] font-medium uppercase tracking-[0.12em] text-slate-500">
              Local development data · session only
            </p>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-3 gap-2 sm:gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="min-w-0 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-3 sm:px-4"
              >
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground sm:gap-2">
                  <Icon size={13} className={stat.color} />
                  <span className="truncate">{stat.label}</span>
                </div>
                <p className="mt-2 text-xl font-semibold tracking-tight text-slate-100">
                  {stat.value}
                </p>
              </div>
            )
          })}
        </div>
      </div>
      <div className="h-px bg-white/[0.05]">
        <div
          className="h-full bg-cyan transition-[width] duration-300"
          style={{ width: `${completionPercent}%` }}
        />
      </div>
    </section>
  )
}
