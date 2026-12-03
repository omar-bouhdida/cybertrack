import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  CircleDot,
  Compass,
  Crosshair,
  FileText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeading } from '@/components/ui/PageHeading'

const quickLinks = [
  { label: 'My Roadmap', detail: 'Plan your next learning step', path: '/roadmap', icon: Compass },
  { label: 'Daily Missions', detail: 'Build a consistent practice', path: '/missions', icon: Crosshair },
  { label: 'Knowledge Base', detail: 'Capture what you discover', path: '/knowledge-base', icon: BookOpen },
]

export function CommandCenterPage() {
  return (
    <>
      <PageHeading
        eyebrow="Personal security operations"
        title="Your command center"
        description="A clear view of your learning, labs, and security work — all in one place."
        action={
          <Link
            to="/roadmap"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-white shadow-[0_5px_20px_rgba(230,57,85,0.16)] transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
          >
            Open my roadmap <ArrowUpRight size={15} />
          </Link>
        }
      />

      <section className="relative mb-6 overflow-hidden rounded-2xl border border-white/[0.08] bg-card p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-32 size-80 rounded-full bg-primary/[0.075] blur-[90px]" />
        <div className="pointer-events-none absolute right-0 top-0 h-full w-[45%] opacity-[0.15] [background-image:linear-gradient(rgba(148,163,184,.18)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,.18)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_left,black,transparent)]" />
        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan/15 bg-cyan/[0.06] px-2.5 py-1 text-[10px] font-medium tracking-wide text-cyan">
              <Sparkles size={12} />
              YOUR WORKSPACE IS READY
            </div>
            <h2 className="max-w-lg text-xl font-semibold leading-snug tracking-[-0.025em] text-white sm:text-[24px]">
              Make your next move in security count.
            </h2>
            <p className="mt-2 max-w-lg text-[12px] leading-5 text-muted-foreground sm:text-[13px]">
              Start with a learning goal, record a lab session, or save a useful
              reference. Your command center will grow with your work.
            </p>
            <Link
              to="/roadmap"
              className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-100 transition hover:text-cyan"
            >
              Set up your first milestone <ChevronRight size={14} className="text-cyan" />
            </Link>
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-3 lg:w-[330px]">
            <div className="rounded-xl border border-white/[0.07] bg-[#0b1321]/75 p-4">
              <div className="mb-5 flex size-8 items-center justify-center rounded-lg bg-primary/[0.12] text-primary">
                <Crosshair size={16} />
              </div>
              <p className="text-[11px] font-medium text-slate-200">Missions</p>
              <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                Your practice starts here
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#0b1321]/75 p-4">
              <div className="mb-5 flex size-8 items-center justify-center rounded-lg bg-purple/[0.12] text-purple">
                <BookOpen size={16} />
              </div>
              <p className="text-[11px] font-medium text-slate-200">Knowledge</p>
              <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                Keep useful notes close
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
        <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-card">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <div>
              <h2 className="text-[13px] font-semibold text-slate-100">Recent activity</h2>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Your workspace timeline
              </p>
            </div>
            <span className="rounded-md border border-white/[0.07] px-2 py-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
              Activity
            </span>
          </div>
          <div className="flex min-h-[214px] flex-col items-center justify-center px-6 py-8 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-slate-500">
              <CircleDot size={17} strokeWidth={1.7} />
            </div>
            <p className="text-xs font-medium text-slate-200">Your timeline is clear</p>
            <p className="mt-1.5 max-w-xs text-[11px] leading-5 text-muted-foreground">
              When you log a mission, lab session, or learning milestone, it will
              show up here.
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-card">
          <div className="border-b border-white/[0.06] px-5 py-4">
            <h2 className="text-[13px] font-semibold text-slate-100">Quick access</h2>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Jump into your workspace
            </p>
          </div>
          <div className="space-y-1 p-2.5">
            {quickLinks.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-white/[0.04]"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.025] text-slate-400 transition group-hover:border-cyan/20 group-hover:text-cyan">
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-medium text-slate-200">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">
                      {item.detail}
                    </span>
                  </span>
                  <ChevronRight
                    size={14}
                    className="text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-slate-300"
                  />
                </Link>
              )
            })}
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue/[0.12] text-blue">
              <FileText size={17} />
            </span>
            <div>
              <h2 className="text-[13px] font-semibold text-slate-100">Build your personal playbook</h2>
              <p className="mt-1 max-w-xl text-[11px] leading-5 text-muted-foreground">
                Save notes and references as you learn. Your knowledge base is a
                private space for the details you want to keep.
              </p>
            </div>
          </div>
          <Link
            to="/knowledge-base"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-white/[0.1] px-3 text-[11px] font-medium text-slate-200 transition hover:border-white/[0.2] hover:bg-white/[0.04]"
          >
            Explore knowledge base <ArrowUpRight size={13} />
          </Link>
        </div>
      </section>

      <div className="mt-6 flex items-center justify-center gap-2 text-[9px] font-medium uppercase tracking-[0.15em] text-slate-600">
        <ShieldCheck size={12} className="text-cyan/70" />
        Personal workspace · No external integrations configured
      </div>
    </>
  )
}
