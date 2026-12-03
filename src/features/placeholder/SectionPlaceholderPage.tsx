import { ArrowUpRight, CircleDashed, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { NavigationItem } from '@/config/navigation'
import { PageHeading } from '@/components/ui/PageHeading'

interface SectionPlaceholderPageProps {
  item: NavigationItem
}

export function SectionPlaceholderPage({
  item,
}: SectionPlaceholderPageProps) {
  const Icon: LucideIcon = item.icon

  return (
    <>
      <PageHeading
        eyebrow={item.group}
        title={item.label}
        description={item.description}
      />
      <section className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/[0.07] bg-card px-6 py-14 text-center">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/35 to-transparent" />
        <div className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/[0.035] blur-[70px]" />
        <div className="relative mb-5 flex size-14 items-center justify-center rounded-2xl border border-cyan/15 bg-cyan/[0.06] text-cyan">
          <Icon size={23} strokeWidth={1.7} />
        </div>
        <p className="relative text-[15px] font-semibold text-slate-100">
          This space is ready for you
        </p>
        <p className="relative mt-2 max-w-md text-xs leading-6 text-muted-foreground">
          This section is a foundation placeholder. Your content and workflows
          can be added here when you are ready.
        </p>
        <div className="relative mt-6 flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-[10px] text-muted-foreground">
          <CircleDashed size={13} className="text-slate-500" />
          No data connected
        </div>
        <Link
          to="/"
          className="relative mt-6 inline-flex items-center gap-2 text-[11px] font-medium text-slate-300 transition hover:text-cyan"
        >
          Back to command center <ArrowUpRight size={13} />
        </Link>
      </section>
    </>
  )
}
