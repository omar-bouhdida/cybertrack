import {
  Bot,
  Cloud,
  Crosshair,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from 'lucide-react'
import type { LearningPhase } from '@/features/command-center/types'

interface LearningPhasesProps {
  phases: LearningPhase[]
}

const phaseIcons: Record<string, LucideIcon> = {
  'linux-foundations': Terminal,
  'pentest-active-directory': Crosshair,
  'ai-security': Bot,
  'soc-digital-forensics': ShieldCheck,
  'azure-cloud-security': Cloud,
}

export function LearningPhases({ phases }: LearningPhasesProps) {
  return (
    <section className="mb-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Learning phases</h2>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Your five-month cybersecurity learning path
          </p>
        </div>
        <span className="hidden text-[9px] uppercase tracking-[0.13em] text-slate-500 sm:block">
          Progress updates as missions are completed
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {phases.map((phase, index) => {
          const Icon = phaseIcons[phase.id] ?? ShieldCheck
          const accent =
            index % 5 === 0
              ? 'text-cyan bg-cyan/[0.09]'
              : index % 5 === 1
                ? 'text-primary bg-primary/[0.09]'
                : index % 5 === 2
                  ? 'text-purple bg-purple/[0.1]'
                  : index % 5 === 3
                    ? 'text-blue bg-blue/[0.1]'
                    : 'text-cyan bg-cyan/[0.09]'

          return (
            <article
              key={phase.id}
              className="rounded-xl border border-white/[0.07] bg-card p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${accent}`}>
                  <Icon size={15} strokeWidth={1.8} />
                </div>
                <span className="rounded-md border border-white/[0.07] px-2 py-1 text-[9px] font-medium text-slate-400">
                  {phase.month}
                </span>
              </div>
              <p className="mt-3 min-h-9 text-[11px] font-semibold leading-[1.4] text-slate-200">
                {phase.title}
              </p>
              <div className="mt-3 flex items-center justify-between text-[9px]">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium text-slate-300">
                  {phase.progressPercent}%
                </span>
              </div>
              <div
                className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]"
                role="progressbar"
                aria-label={`${phase.month} phase progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={phase.progressPercent}
              >
                <div
                  className="h-full rounded-full bg-cyan"
                  style={{ width: `${phase.progressPercent}%` }}
                />
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
