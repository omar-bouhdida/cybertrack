import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface DialogProps {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
}

export function Dialog({ title, description, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    dialogRef.current?.focus()
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#030712]/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-dialog-title"
        aria-describedby={description ? 'dashboard-dialog-description' : undefined}
        tabIndex={-1}
        className="max-h-[min(88vh,720px)] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#101a2a] shadow-2xl shadow-black/50 outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4 sm:px-6">
          <div>
            <h2
              id="dashboard-dialog-title"
              className="text-sm font-semibold text-slate-100"
            >
              {title}
            </h2>
            {description && (
              <p
                id="dashboard-dialog-description"
                className="mt-1 text-[11px] leading-5 text-muted-foreground"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-white/[0.06] hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
        <div className="px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  )
}
