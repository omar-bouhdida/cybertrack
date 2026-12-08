import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { CommandCenterPage } from '@/features/command-center/CommandCenterPage'
import { SectionPlaceholderPage } from '@/features/placeholder/SectionPlaceholderPage'
import { navigationItems } from '@/config/navigation'

const MissionCalendarPage = lazy(() =>
  import('@/features/learning/pages/MissionCalendarPage').then((module) => ({
    default: module.MissionCalendarPage,
  })),
)
const MissionDetailPage = lazy(() =>
  import('@/features/learning/pages/MissionDetailPage').then((module) => ({
    default: module.MissionDetailPage,
  })),
)
const MissionsPage = lazy(() =>
  import('@/features/learning/pages/MissionsPage').then((module) => ({
    default: module.MissionsPage,
  })),
)
const RoadmapPage = lazy(() =>
  import('@/features/learning/pages/RoadmapPage').then((module) => ({
    default: module.RoadmapPage,
  })),
)
const RoadmapPhasePage = lazy(() =>
  import('@/features/learning/pages/RoadmapPhasePage').then((module) => ({
    default: module.RoadmapPhasePage,
  })),
)

const learningPaths = new Set(['/roadmap', '/missions'])

function LearningPageFallback() {
  return (
    <div
      role="status"
      className="rounded-xl border border-white/[0.07] bg-card p-5 text-[10px] text-muted-foreground"
    >
      Loading learning workspace…
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CommandCenterPage />} />
          <Route
            path="roadmap"
            element={
              <Suspense fallback={<LearningPageFallback />}>
                <RoadmapPage />
              </Suspense>
            }
          />
          <Route
            path="roadmap/:phaseId"
            element={
              <Suspense fallback={<LearningPageFallback />}>
                <RoadmapPhasePage />
              </Suspense>
            }
          />
          <Route
            path="missions"
            element={
              <Suspense fallback={<LearningPageFallback />}>
                <MissionsPage />
              </Suspense>
            }
          />
          <Route
            path="missions/calendar"
            element={
              <Suspense fallback={<LearningPageFallback />}>
                <MissionCalendarPage />
              </Suspense>
            }
          />
          <Route
            path="missions/:missionId"
            element={
              <Suspense fallback={<LearningPageFallback />}>
                <MissionDetailPage />
              </Suspense>
            }
          />
          {navigationItems
            .filter(
              (item) => item.path !== '/' && !learningPaths.has(item.path),
            )
            .map((item) => (
              <Route
                key={item.path}
                path={item.path.slice(1)}
                element={<SectionPlaceholderPage item={item} />}
              />
            ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
