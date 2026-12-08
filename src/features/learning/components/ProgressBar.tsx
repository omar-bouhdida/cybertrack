interface ProgressBarProps {
  label: string
  value: number
  detail?: string
}

export function ProgressBar({ label, value, detail }: ProgressBarProps) {
  const safeValue = Math.min(100, Math.max(0, value))

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-[10px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-slate-300">
          {detail ?? `${safeValue}%`}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}
        className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
      >
        <div
          className="h-full rounded-full bg-cyan"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  )
}
