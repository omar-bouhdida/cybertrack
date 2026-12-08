import { lazy, Suspense, useState } from 'react'
import { PageHeading } from '@/components/ui/PageHeading'
import { developmentDashboardData } from '@/features/command-center/data/developmentDashboardData'
import { DashboardActionDialog } from '@/features/command-center/components/DashboardActionDialog'
import { LearningPhases } from '@/features/command-center/components/LearningPhases'
import { MissionDetailsDialog } from '@/features/command-center/components/MissionDetailsDialog'
import { QuickActions } from '@/features/command-center/components/QuickActions'
import { RoadmapProgress } from '@/features/command-center/components/RoadmapProgress'
import { TodayMissionCard } from '@/features/command-center/components/TodayMissionCard'
import type { QuickActionKind } from '@/features/command-center/components/QuickActions'
import { useCommandCenterData } from '@/features/command-center/hooks/useCommandCenterData'

const LearningAnalytics = lazy(() =>
  import('@/features/command-center/components/LearningAnalytics').then(
    ({ LearningAnalytics: component }) => ({ default: component }),
  ),
)

export function CommandCenterPage() {
  const { state, startMission, addProject, addStudySession, addTechnicalNote } =
    useCommandCenterData()
  const [activeDialog, setActiveDialog] = useState<QuickActionKind | null>(null)
  const completedCount = state.completedMissions.length
  const inProgressCount = state.missionStatus === 'in_progress' ? 1 : 0
  const remainingCount = Math.max(
    0,
    developmentDashboardData.totalMissionCount -
      completedCount -
      inProgressCount,
  )

  return (
    <>
      <PageHeading
        eyebrow="Personal security operations"
        title="Your command center"
        description="Track your roadmap, practice, and learning activity from one workspace."
      />

      <RoadmapProgress
        total={developmentDashboardData.totalMissionCount}
        completed={completedCount}
        inProgress={inProgressCount}
        remaining={remainingCount}
      />

      <LearningPhases phases={developmentDashboardData.phases} />

      <TodayMissionCard
        mission={developmentDashboardData.todayMission}
        status={state.missionStatus}
        onOpenDetails={() => setActiveDialog('mission')}
      />

      <QuickActions onSelect={setActiveDialog} />

      <Suspense
        fallback={
          <div
            className="mb-6 flex min-h-40 items-center justify-center rounded-xl border border-white/[0.07] bg-card text-[10px] text-muted-foreground"
            role="status"
          >
            Loading learning analytics…
          </div>
        }
      >
        <LearningAnalytics
          state={state}
          activeMissionDomain={developmentDashboardData.todayMission.domain}
        />
      </Suspense>

      {activeDialog === 'mission' && (
        <MissionDetailsDialog
          mission={developmentDashboardData.todayMission}
          status={state.missionStatus}
          onStart={() => {
            startMission()
            setActiveDialog(null)
          }}
          onClose={() => setActiveDialog(null)}
        />
      )}
      {activeDialog && activeDialog !== 'mission' && (
        <DashboardActionDialog
          key={activeDialog}
          action={activeDialog}
          onClose={() => setActiveDialog(null)}
          onAddProject={addProject}
          onAddStudySession={addStudySession}
          onAddTechnicalNote={addTechnicalNote}
        />
      )}
    </>
  )
}
