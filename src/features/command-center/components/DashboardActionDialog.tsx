import type { FormEvent } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { learningDomains } from '@/features/command-center/types'
import type {
  Project,
  StudySession,
  TechnicalNote,
} from '@/features/command-center/types'
import type { QuickActionKind } from '@/features/command-center/components/QuickActions'

type FormActionKind = Exclude<QuickActionKind, 'mission'>

interface DashboardActionDialogProps {
  action: FormActionKind
  onClose: () => void
  onAddProject: (project: Project) => void
  onAddStudySession: (session: StudySession) => void
  onAddTechnicalNote: (note: TechnicalNote) => void
}

const actionLabels: Record<FormActionKind, { title: string; submit: string }> = {
  project: { title: 'Add a project', submit: 'Save project' },
  study: { title: 'Record a study session', submit: 'Save session' },
  note: { title: 'Create a technical note', submit: 'Save note' },
}

function getLocalDateInputValue(): string {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function fieldClassName() {
  return 'mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#0b1321] px-3 py-2.5 text-[11px] text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan/40 focus:ring-1 focus:ring-cyan/30'
}

function DomainField() {
  return (
    <label className="block text-[10px] font-medium text-slate-300">
      Learning domain
      <select
        name="domain"
        required
        defaultValue={learningDomains[0]}
        className={fieldClassName()}
      >
        {learningDomains.map((domain) => (
          <option key={domain} value={domain}>
            {domain}
          </option>
        ))}
      </select>
    </label>
  )
}

export function DashboardActionDialog({
  action,
  onClose,
  onAddProject,
  onAddStudySession,
  onAddTechnicalNote,
}: DashboardActionDialogProps) {
  const labels = actionLabels[action]

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const domainValue = formData.get('domain')
    const domain =
      typeof domainValue === 'string'
        ? learningDomains.find((candidate) => candidate === domainValue)
        : undefined
    if (!domain) throw new Error('Choose a valid learning domain.')
    const now = new Date().toISOString()
    const id = crypto.randomUUID()

    if (action === 'project') {
      onAddProject({
        id,
        title: String(formData.get('title')).trim(),
        domain,
        summary: String(formData.get('details')).trim(),
        createdAt: now,
      })
    } else if (action === 'study') {
      const durationMinutes = Number(formData.get('duration'))
      const selectedDate = String(formData.get('date'))
      const studiedAt = new Date(`${selectedDate}T12:00:00`).toISOString()
      onAddStudySession({
        id,
        domain,
        durationMinutes,
        studiedAt,
        notes: String(formData.get('details')).trim(),
      })
    } else {
      onAddTechnicalNote({
        id,
        title: String(formData.get('title')).trim(),
        domain,
        content: String(formData.get('details')).trim(),
        createdAt: now,
      })
    }

    onClose()
  }

  return (
    <Dialog
      title={labels.title}
      description="Saved to local development state for this session. No external service is connected."
      onClose={onClose}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {action === 'study' ? (
          <>
            <label className="block text-[10px] font-medium text-slate-300">
              Session date
              <input
                name="date"
                type="date"
                required
                defaultValue={getLocalDateInputValue()}
                className={fieldClassName()}
              />
            </label>
            <label className="block text-[10px] font-medium text-slate-300">
              Duration in minutes
              <input
                name="duration"
                type="number"
                required
                min={1}
                max={1440}
                step={1}
                placeholder="45"
                className={fieldClassName()}
              />
            </label>
            <DomainField />
            <label className="block text-[10px] font-medium text-slate-300">
              Session notes <span className="text-slate-500">(optional)</span>
              <textarea
                name="details"
                rows={3}
                placeholder="What did you study?"
                className={`${fieldClassName()} resize-y`}
              />
            </label>
          </>
        ) : (
          <>
            <label className="block text-[10px] font-medium text-slate-300">
              {action === 'project' ? 'Project name' : 'Note title'}
              <input
                name="title"
                type="text"
                required
                maxLength={100}
                placeholder={
                  action === 'project'
                    ? 'e.g. Home lab hardening'
                    : 'e.g. Linux permission notes'
                }
                className={fieldClassName()}
              />
            </label>
            <DomainField />
            <label className="block text-[10px] font-medium text-slate-300">
              {action === 'project' ? 'Summary' : 'Note content'}
              <textarea
                name="details"
                rows={4}
                required={action === 'note'}
                maxLength={4000}
                placeholder={
                  action === 'project'
                    ? 'What are you building or exploring?'
                    : 'Write your technical note...'
                }
                className={`${fieldClassName()} resize-y`}
              />
            </label>
          </>
        )}

        <div className="flex justify-end gap-2 border-t border-white/[0.07] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-white/[0.1] px-3 text-[10px] font-medium text-slate-300 transition hover:bg-white/[0.04]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-primary px-3.5 text-[10px] font-semibold text-white transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
          >
            {labels.submit}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
