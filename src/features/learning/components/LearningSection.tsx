import type { ReactNode } from 'react'

interface LearningSectionProps {
  title: string
  icon: ReactNode
  children: ReactNode
}

export function LearningSection({
  title,
  icon,
  children,
}: LearningSectionProps) {
  return (
    <section className="rounded-xl border border-white/[0.07] bg-card p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-cyan">
          {icon}
        </span>
        <h2 className="text-[12px] font-semibold text-slate-100">{title}</h2>
      </div>
      {children}
    </section>
  )
}
