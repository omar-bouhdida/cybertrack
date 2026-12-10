import { ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

export function AuthPageLayout({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="pointer-events-none absolute left-1/2 top-[-180px] size-[520px] -translate-x-1/2 rounded-full bg-cyan/[0.055] blur-[110px]" />
      <section className="relative w-full max-w-[440px]">
        <div className="mb-7 flex items-center justify-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
            <ShieldCheck size={21} strokeWidth={2.2} />
          </div>
          <p className="text-[15px] font-semibold tracking-[0.12em] text-white">
            CYBERTRACK
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-card p-6 shadow-2xl shadow-black/30 sm:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-xl font-semibold text-slate-100">{title}</h1>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
      </section>
    </main>
  )
}
