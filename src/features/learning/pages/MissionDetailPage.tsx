import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCheck,
  Clock3,
  ExternalLink,
  FileCheck2,
  Link2,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  SkipForward,
  Target,
  Wrench,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeading } from '@/components/ui/PageHeading'
import { LearningSection } from '@/features/learning/components/LearningSection'
import { MissionStatusBadge } from '@/features/learning/components/MissionStatusBadge'
import { LearningServiceStatus } from '@/features/learning/components/LearningServiceStatus'
import { ProgressBar } from '@/features/learning/components/ProgressBar'
import { useLearningService } from '@/features/learning/hooks/useLearningService'
import { getElapsedMissionSeconds } from '@/features/learning/services/developmentLearningService'
import type {
  LearningService,
  LearningServiceSnapshot,
  ServiceResult,
} from '@/features/learning/types'

function InlineList({ items }: { items: string[] }) {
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

function getFeedback(result: ServiceResult, successText: string): string {
  return result.success ? successText : result.error
}

function formatElapsedTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
}

export function MissionDetailPage() {
  const { missionId = '' } = useParams()
  return <MissionDetailContent key={missionId} missionId={missionId} />
}

function MissionDetailContent({ missionId }: { missionId: string }) {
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

  return (
    <>
      <LearningServiceStatus
        lifecycle={learning.lifecycle}
        connection={learning.connection}
        error={learning.error}
        retry={learning.retry}
      />
      <MissionDetailReady
        missionId={missionId}
        snapshot={learning.snapshot}
        service={learning.service}
        isSaving={learning.savingMissionIds.includes(missionId)}
      />
    </>
  )
}

function MissionDetailReady({
  missionId,
  snapshot,
  service,
  isSaving,
}: {
  missionId: string
  snapshot: LearningServiceSnapshot
  service: LearningService
  isSaving: boolean
}) {
  const mission = service.getMission(missionId)
  const userState = snapshot.missionStates[missionId]
  const [feedback, setFeedback] = useState('')
  const [personalNotes, setPersonalNotes] = useState(
    () => userState?.personalNotes ?? '',
  )
  const [evidenceTitle, setEvidenceTitle] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [now, setNow] = useState(0)
  const timerStartedAt = userState?.timerStartedAt

  useEffect(() => {
    if (timerStartedAt === undefined || timerStartedAt === null) return
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(intervalId)
  }, [timerStartedAt])

  if (!mission || !userState) {
    return (
      <section className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-card px-6 text-center">
        <h1 className="text-lg font-semibold text-slate-100">
          Mission not found
        </h1>
        <p className="mt-2 max-w-md text-[11px] leading-5 text-muted-foreground">
          The mission ID in this link does not match an available curriculum
          mission. Return to the mission list and choose a scheduled day.
        </p>
        <Link
          to="/missions"
          className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.1] px-3 text-[10px] font-medium text-slate-200 hover:bg-white/[0.04]"
        >
          <ArrowLeft size={13} /> Back to authored missions
        </Link>
      </section>
    )
  }

  const activeMission = mission
  const phase = service.getPhase(mission.phaseId)
  const completedTasks = mission.practicalTasks.filter((task) =>
    userState.completedTaskIds.includes(task.id),
  ).length
  const taskPercent =
    mission.practicalTasks.length > 0
      ? Math.round((completedTasks / mission.practicalTasks.length) * 100)
      : 0
  const elapsedSeconds = getElapsedMissionSeconds(
    userState,
    now || userState.timerStartedAt || 0,
  )
  const canEditTasks =
    userState.status !== 'completed' && userState.status !== 'skipped'

  function showResult(result: ServiceResult, successText: string) {
    setFeedback(getFeedback(result, successText))
  }

  async function showAsyncResult(
    resultPromise: Promise<ServiceResult>,
    successText: string,
  ) {
    setFeedback('Saving mission status…')
    try {
      showResult(await resultPromise, successText)
    } catch (caught) {
      showResult(
        {
          success: false,
          error:
            caught instanceof Error
              ? caught.message
              : 'Mission status could not be saved.',
        },
        successText,
      )
    }
  }

  function handleEvidenceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = service.addEvidenceLink(
      activeMission.id,
      evidenceTitle,
      evidenceUrl,
    )
    showResult(result, 'Evidence link added to this mission.')
    if (result.success) {
      setEvidenceTitle('')
      setEvidenceUrl('')
    }
  }

  return (
    <>
      <PageHeading
        eyebrow={`Day ${String(mission.dayNumber).padStart(2, '0')} · ${phase?.month ?? 'Learning phase'} ${phase?.year ?? ''}`}
        title={mission.title}
        description={mission.objective}
        action={
          <Link
            to="/missions"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-white/[0.1] px-3 text-[10px] font-medium text-slate-300 transition hover:bg-white/[0.04]"
          >
            <ArrowLeft size={13} /> Mission list
          </Link>
        }
      />

      <section className="mb-5 grid gap-4 rounded-2xl border border-white/[0.07] bg-card p-5 sm:grid-cols-[1fr_260px] sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <MissionStatusBadge status={userState.status} />
            <span className="rounded-md border border-white/[0.08] px-2 py-1 text-[9px] text-slate-400">
              {mission.domain}
            </span>
            <span className="text-[9px] text-slate-500">
              {mission.difficulty} · {mission.estimatedDurationMinutes} min
            </span>
          </div>
          <p className="mt-3 text-[10px] leading-5 text-muted-foreground">
            {phase?.title}
          </p>
        </div>
        <ProgressBar
          label="Practical task progress"
          value={taskPercent}
          detail={`${completedTasks} / ${mission.practicalTasks.length} · ${taskPercent}%`}
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(290px,0.7fr)]">
        <div className="space-y-4">
          <LearningSection title="Learning objective" icon={<Target size={15} />}>
            <p className="text-[11px] leading-5 text-slate-300">
              {mission.objective}
            </p>
          </LearningSection>
          <LearningSection title="Security concepts" icon={<ShieldCheck size={15} />}>
            <InlineList items={mission.securityConcepts} />
          </LearningSection>

          <LearningSection title="Practical task checklist" icon={<CheckCheck size={15} />}>
            <p className="mb-4 text-[10px] leading-5 text-muted-foreground">
              Check off each task as you complete it. All tasks are required
              before you can mark this mission complete.
            </p>
            <div className="space-y-2">
              {mission.practicalTasks.map((task) => {
                const checked = userState.completedTaskIds.includes(task.id)
                return (
                  <label
                    key={task.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                      checked
                        ? 'border-cyan/15 bg-cyan/[0.04]'
                        : 'border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.035]'
                    } ${!canEditTasks ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!canEditTasks || isSaving}
                      onChange={() => {
                        void showAsyncResult(
                          service.toggleTask(mission.id, task.id),
                          'Task checklist updated.',
                        )
                      }}
                      className="mt-0.5 size-3.5 accent-cyan"
                    />
                    <span className="flex-1 text-[10px] leading-5 text-slate-300">
                      {task.title}
                    </span>
                    {checked && <Check size={13} className="mt-0.5 text-cyan" />}
                  </label>
                )
              })}
            </div>
          </LearningSection>

          <LearningSection title="Detailed learning instructions" icon={<BookOpen size={15} />}>
            <ol className="space-y-3">
              {mission.instructions.map((instruction, index) => (
                <li
                  key={instruction}
                  className="flex items-start gap-3 text-[11px] leading-5 text-slate-300"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-[9px] text-cyan">
                    {index + 1}
                  </span>
                  {instruction}
                </li>
              ))}
            </ol>
          </LearningSection>

          <div className="grid gap-4 md:grid-cols-2">
            <LearningSection title="Prerequisites" icon={<CheckCheck size={15} />}>
              <InlineList items={mission.prerequisites} />
            </LearningSection>
            <LearningSection title="Tools" icon={<Wrench size={15} />}>
              <InlineList items={mission.tools} />
            </LearningSection>
          </div>

          <LearningSection title="Environment setup" icon={<Wrench size={15} />}>
            <p className="text-[11px] leading-5 text-slate-300">
              {mission.environmentSetup}
            </p>
          </LearningSection>
          {mission.starterData && (
            <LearningSection
              title="Synthetic starter data"
              icon={<FileCheck2 size={15} />}
            >
              <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-white/[0.07] bg-[#0b1321] p-3 font-mono text-[9px] leading-5 text-slate-300">
                {mission.starterData}
              </pre>
            </LearningSection>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <LearningSection title="Validation steps" icon={<CheckCheck size={15} />}>
              <InlineList items={mission.validationSteps} />
            </LearningSection>
            <LearningSection title="Expected results" icon={<FileCheck2 size={15} />}>
              <InlineList items={mission.expectedResults} />
            </LearningSection>
            <LearningSection title="Deliverables" icon={<FileCheck2 size={15} />}>
              <InlineList items={mission.deliverables} />
            </LearningSection>
            <LearningSection title="Documentation requirements" icon={<BookOpen size={15} />}>
              <InlineList items={mission.documentationRequirements} />
            </LearningSection>
          </div>

          <LearningSection title="Resources" icon={<ExternalLink size={15} />}>
            <ul className="space-y-3">
              {mission.resourceLinks.map((resource) => (
                <li key={resource.url}>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-start gap-2 text-[10px] leading-5 text-cyan hover:text-cyan/80"
                  >
                    <ArrowUpRight size={12} className="mt-1 shrink-0" />
                    {resource.label}
                  </a>
                </li>
              ))}
            </ul>
          </LearningSection>
        </div>

        <aside className="space-y-4">
          <LearningSection title="Mission controls" icon={<Clock3 size={15} />}>
            <div className="rounded-lg border border-white/[0.07] bg-[#0b1321] p-4">
              <p className="text-center font-mono text-2xl font-semibold tabular-nums text-slate-100">
                {formatElapsedTime(
                  getElapsedMissionSeconds(
                    userState,
                    now || userState.timerStartedAt || 0,
                  ),
                )}
              </p>
              <p className="mt-1 text-center text-[9px] uppercase tracking-[0.13em] text-slate-500">
                Time tracked on this mission
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {userState.timerStartedAt === null ? (
                  <button
                    type="button"
                    disabled={
                      isSaving ||
                      userState.status === 'completed' ||
                      userState.status === 'skipped'
                    }
                    onClick={() =>
                      void showAsyncResult(
                        service.startTimer(mission.id),
                        'Timer started.',
                      )
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[9px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Play size={11} fill="currentColor" /> Start timer
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      showResult(service.stopTimer(mission.id), 'Timer paused.')
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan px-3 text-[9px] font-semibold text-[#07111b] hover:bg-cyan/90"
                  >
                    Pause timer
                  </button>
                )}
                <button
                  type="button"
                  disabled={
                    elapsedSeconds === 0 ||
                    userState.status === 'completed' ||
                    userState.status === 'skipped'
                  }
                  onClick={() =>
                    showResult(
                      service.resetTimer(mission.id),
                      'Timer reset.',
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] px-3 text-[9px] text-slate-300 hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw size={11} /> Reset
                </button>
              </div>
            </div>
            <p className="mt-3 text-center text-[9px] text-muted-foreground">
              Time is measured locally and is not saved to a backend.
            </p>
          </LearningSection>

          <LearningSection title="Mission status" icon={<Target size={15} />}>
            <div className="space-y-3">
              <MissionStatusBadge status={userState.status} />
              {userState.status === 'skipped' ? (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    void showAsyncResult(
                      service.restoreMission(mission.id),
                      'Mission restored to available.',
                    )
                  }
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] text-[10px] font-medium text-slate-200 hover:bg-white/[0.04]"
                >
                  Restore mission
                </button>
              ) : (
                <>
                  {userState.status === 'available' && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() =>
                        void showAsyncResult(
                          service.startMission(mission.id),
                          'Mission moved to in progress.',
                        )
                      }
                      className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary text-[10px] font-semibold text-white hover:bg-primary/90"
                    >
                      <Play size={12} fill="currentColor" /> Start mission
                    </button>
                  )}
                  {userState.status !== 'completed' && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() =>
                        void showAsyncResult(
                          service.skipMission(mission.id),
                          'Mission marked as skipped.',
                        )
                      }
                      className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] text-[10px] text-slate-300 hover:bg-white/[0.04]"
                    >
                      <SkipForward size={12} /> Skip mission
                    </button>
                  )}
                  {userState.status !== 'completed' && (
                    <button
                      type="button"
                      disabled={
                        isSaving ||
                        completedTasks !== mission.practicalTasks.length
                      }
                      onClick={() =>
                        void showAsyncResult(
                          service.completeMission(mission.id),
                          'Mission completed.',
                        )
                      }
                      className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-cyan/20 bg-cyan/[0.07] text-[10px] font-semibold text-cyan hover:bg-cyan/[0.12] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <CheckCheck size={13} /> Complete mission
                    </button>
                  )}
                </>
              )}
              <p className="min-h-4 text-center text-[9px] text-muted-foreground" aria-live="polite">
                {feedback}
              </p>
            </div>
          </LearningSection>

          <LearningSection title="Personal notes" icon={<BookOpen size={15} />}>
            <label className="block">
              <span className="sr-only">Personal mission notes</span>
              <textarea
                value={personalNotes}
                maxLength={5000}
                rows={5}
                onChange={(event) => setPersonalNotes(event.currentTarget.value)}
                placeholder="Record observations or questions..."
                className="w-full resize-y rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 py-2.5 text-[10px] leading-5 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan/40"
              />
            </label>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[8px] text-slate-500">
                {personalNotes.length} / 5000
              </span>
              <button
                type="button"
                onClick={() =>
                  showResult(
                    service.setPersonalNotes(mission.id, personalNotes),
                    'Personal notes saved for this session.',
                  )
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[9px] font-medium text-slate-300 hover:bg-white/[0.04]"
              >
                <Save size={11} /> Save notes
              </button>
            </div>
          </LearningSection>

          <LearningSection title="Evidence links" icon={<Link2 size={15} />}>
            <form className="space-y-2.5" onSubmit={handleEvidenceSubmit}>
              <input
                type="text"
                value={evidenceTitle}
                maxLength={120}
                onChange={(event) => setEvidenceTitle(event.currentTarget.value)}
                placeholder="Evidence title"
                required
                className="h-9 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan/40"
              />
              <input
                type="url"
                value={evidenceUrl}
                onChange={(event) => setEvidenceUrl(event.currentTarget.value)}
                placeholder="https://..."
                required
                className="h-9 w-full rounded-lg border border-white/[0.09] bg-[#0b1321] px-3 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan/40"
              />
              <button
                type="submit"
                className="h-8 w-full rounded-lg border border-white/[0.1] text-[9px] font-medium text-slate-300 hover:bg-white/[0.04]"
              >
                Add evidence link
              </button>
            </form>
            {userState.evidenceLinks.length > 0 && (
              <ul className="mt-4 space-y-2 border-t border-white/[0.06] pt-3">
                {userState.evidenceLinks.map((evidence) => (
                  <li
                    key={evidence.id}
                    className="flex items-start justify-between gap-2"
                  >
                    <a
                      href={evidence.url}
                      target="_blank"
                      rel="noreferrer"
                      className="min-w-0 break-all text-[9px] leading-4 text-cyan hover:text-cyan/80"
                    >
                      {evidence.title} <ExternalLink size={10} className="inline" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        showResult(
                          service.removeEvidenceLink(mission.id, evidence.id),
                          'Evidence link removed.',
                        )
                      }
                      className="shrink-0 text-[8px] text-slate-500 hover:text-primary"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </LearningSection>
        </aside>
      </div>
    </>
  )
}
