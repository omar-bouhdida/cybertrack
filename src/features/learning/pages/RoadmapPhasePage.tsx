import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCheck,
  ClipboardList,
  FlaskConical,
  GraduationCap,
  Shield,
  Wrench,
} from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { PageHeading } from '@/components/ui/PageHeading'
import { LearningSection } from '@/features/learning/components/LearningSection'
import { ProgressBar } from '@/features/learning/components/ProgressBar'
import { useLearningService } from '@/features/learning/hooks/useLearningService'
import { LearningServiceStatus } from '@/features/learning/components/LearningServiceStatus'
import { calculatePhaseProgress } from '@/features/learning/utils/progress'

interface ContentListProps {
  items: string[]
}

function ContentList({ items }: ContentListProps) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-start gap-2.5 text-[11px] leading-5 text-slate-300"
        >
          <span className="mt-[7px] size-1 shrink-0 rounded-full bg-cyan/70" />
          {item}
        </li>
      ))}
    </ul>
  )
}

export function RoadmapPhasePage() {
  const { phaseId = '' } = useParams()
  const learning = useLearningService()
  if (
    !learning.snapshot ||
    !learning.service ||
    learning.lifecycle !== 'ready'
  ) {
    return (
      <LearningServiceStatus
        lifecycle={learning.lifecycle}
        connection={learning.connection}
        error={learning.error}
        retry={learning.retry}
      />
    )
  }
  const { snapshot, service } = learning
  const phase = service.getPhase(phaseId)
  if (!phase) return <Navigate to="/roadmap" replace />

  const progress = calculatePhaseProgress(snapshot).find(
    (item) => item.phaseId === phase.id,
  )
  const phaseMissions = service
    .getMissions()
    .filter((mission) => mission.phaseId === phase.id)

  return (
    <>
      <LearningServiceStatus
        lifecycle={learning.lifecycle}
        connection={learning.connection}
        error={learning.error}
        retry={learning.retry}
      />
      <PageHeading
        eyebrow={`${phase.month} ${phase.year} · Phase ${phase.order} of 5`}
        title={phase.title}
        description={phase.description}
        action={
          <Link
            to="/roadmap"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-white/[0.1] px-3 text-[10px] font-medium text-slate-300 transition hover:bg-white/[0.04]"
          >
            <ArrowLeft size={13} /> All phases
          </Link>
        }
      />

      <section className="mb-5 grid gap-4 rounded-2xl border border-white/[0.07] bg-card p-5 sm:grid-cols-[1fr_260px] sm:items-center sm:p-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan">
            Phase duration
          </p>
          <p className="mt-1.5 text-sm font-medium text-slate-100">
            1 month · {phase.scheduledMissionCount} weekday learning slots
          </p>
          <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
            {phaseMissions.length} of {phase.scheduledMissionCount} missions are
            fully authored for this phase.
          </p>
        </div>
        <ProgressBar
          label="Phase completion"
          value={progress?.completionPercent ?? 0}
          detail={`${progress?.completed ?? 0} / ${phase.scheduledMissionCount} complete · ${progress?.completionPercent ?? 0}%`}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <LearningSection title="Learning objectives" icon={<GraduationCap size={15} />}>
          <ContentList items={phase.learningObjectives} />
        </LearningSection>
        <LearningSection title="Technical subjects" icon={<BookOpen size={15} />}>
          <ContentList items={phase.technicalSubjects} />
        </LearningSection>
        <LearningSection title="Required tools" icon={<Wrench size={15} />}>
          <ContentList items={phase.requiredTools} />
        </LearningSection>
        <LearningSection title="Practical exercises" icon={<FlaskConical size={15} />}>
          <ContentList items={phase.practicalExercises} />
        </LearningSection>
        <LearningSection title="TryHackMe resources" icon={<Shield size={15} />}>
          <ul className="space-y-3">
            {phase.tryHackMeResources.map((resource) => (
              <li key={resource.url}>
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-start gap-2 text-[11px] leading-5 text-cyan hover:text-cyan/80"
                >
                  <ArrowRight size={13} className="mt-1 shrink-0" />
                  {resource.label}
                </a>
              </li>
            ))}
          </ul>
        </LearningSection>
        <LearningSection title="Associated projects" icon={<ClipboardList size={15} />}>
          <ContentList items={phase.associatedProjects} />
        </LearningSection>
        <LearningSection title="Monthly deliverables" icon={<ClipboardList size={15} />}>
          <ContentList items={phase.monthlyDeliverables} />
        </LearningSection>
        <LearningSection title="Completion criteria" icon={<CheckCheck size={15} />}>
          <ContentList items={phase.completionCriteria} />
        </LearningSection>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-card px-5 py-4">
        <p className="text-[10px] text-muted-foreground">
          Mission progress changes when authored mission checklists are completed.
        </p>
        <Link
          to={`/missions?phase=${phase.id}`}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-[10px] font-semibold text-white transition hover:bg-primary/90"
        >
          View phase missions <ArrowRight size={13} />
        </Link>
      </div>
    </>
  )
}
