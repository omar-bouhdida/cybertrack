import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, BookOpen, Clock3, Crosshair, FolderKanban, StickyNote } from 'lucide-react'
import { buildDomainProgressData, buildRecentActivity, buildWeeklyLearningData } from '@/features/command-center/utils/analytics'
import type {
  CommandCenterState,
  LearningDomain,
} from '@/features/command-center/types'

interface LearningAnalyticsProps {
  state: CommandCenterState
  activeMissionDomain: LearningDomain
}

const tooltipStyle = {
  backgroundColor: '#0d1422',
  border: '1px solid rgba(148, 163, 184, 0.16)',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '11px',
}

function PanelHeading({
  title,
  detail,
  metric,
}: {
  title: string
  detail: string
  metric?: string
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] px-4 py-4 sm:px-5">
      <div>
        <h3 className="text-[12px] font-semibold text-slate-100">{title}</h3>
        <p className="mt-1 text-[10px] text-muted-foreground">{detail}</p>
      </div>
      {metric && (
        <span className="shrink-0 rounded-md border border-white/[0.07] px-2 py-1 text-[10px] font-medium text-slate-300">
          {metric}
        </span>
      )}
    </div>
  )
}

function formatActivityTime(occurredAt: string): string {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(occurredAt))
}

const activityIcons = {
  mission: Crosshair,
  project: FolderKanban,
  study: Clock3,
  note: StickyNote,
} as const

const activityColors = {
  mission: 'text-primary bg-primary/[0.1]',
  project: 'text-purple bg-purple/[0.1]',
  study: 'text-cyan bg-cyan/[0.1]',
  note: 'text-blue bg-blue/[0.1]',
} as const

const domainLabels: Record<LearningDomain, string> = {
  'Linux Security & Foundations': 'Linux Foundations',
  'Penetration Testing & Active Directory': 'Pen Testing & AD',
  'AI & Agentic AI Security': 'AI & Agentic AI',
  'SOC, Blue Team & Digital Forensics': 'SOC & Forensics',
  'Azure Cloud Security': 'Azure Cloud',
}

export function LearningAnalytics({
  state,
  activeMissionDomain,
}: LearningAnalyticsProps) {
  const weeklyData = buildWeeklyLearningData(
    state.studySessions,
    state.completedMissions,
  )
  const domainData = buildDomainProgressData(state, activeMissionDomain)
  const domainChartData = domainData.map((point) => ({
    ...point,
    domainLabel: domainLabels[point.domain],
  }))
  const recentActivity = buildRecentActivity(state.activity)
  const weeklyHours = weeklyData.reduce((total, point) => total + point.hours, 0)
  const completedThisWeek = weeklyData.reduce(
    (total, point) => total + point.missions,
    0,
  )
  const hasStudyData = weeklyData.some((point) => point.hours > 0)
  const hasMissionData = weeklyData.some((point) => point.missions > 0)
  const hasDomainData = domainData.some(
    (point) => point.completed > 0 || point.inProgress > 0,
  )
  const hoursAxisMax = Math.max(
    1,
    Math.ceil(Math.max(...weeklyData.map((point) => point.hours))),
  )
  const missionsAxisMax = Math.max(
    1,
    ...weeklyData.map((point) => point.missions),
  )
  const domainAxisMax = Math.max(
    1,
    ...domainData.map((point) => point.completed + point.inProgress),
  )

  return (
    <section className="mb-6">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-slate-100">Learning analytics</h2>
        <p className="mt-1 text-[10px] text-muted-foreground">
          Activity recorded in this workspace · last 7 days
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <article className="overflow-hidden rounded-xl border border-white/[0.07] bg-card">
          <PanelHeading
            title="Weekly learning hours"
            detail="Study time logged by day"
            metric={`${weeklyHours.toFixed(1)} hrs`}
          />
          <div className="relative h-[225px] px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 5, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="hoursFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#718096', fontSize: 10 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#718096', fontSize: 9 }}
                  tickFormatter={(value: number) => `${value}h`}
                  domain={[0, hoursAxisMax]}
                  tickCount={2}
                  allowDecimals={false}
                  width={34}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: '#cbd5e1' }}
                  formatter={(value) => [`${Number(value).toFixed(1)} hrs`, 'Study time']}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  fill="url(#hoursFill)"
                  activeDot={{ r: 4, fill: '#22d3ee', stroke: '#0d1422', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
            {!hasStudyData && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-2">
                <span className="rounded-md border border-white/[0.07] bg-[#0d1422]/90 px-2.5 py-1.5 text-[9px] text-slate-500">
                  No study sessions recorded yet
                </span>
              </div>
            )}
          </div>
        </article>

        <article className="overflow-hidden rounded-xl border border-white/[0.07] bg-card">
          <PanelHeading
            title="Completed missions by week"
            detail="Missions completed by day"
            metric={`${completedThisWeek} complete`}
          />
          <div className="relative h-[225px] px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 5, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#718096', fontSize: 10 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#718096', fontSize: 9 }}
                  domain={[0, missionsAxisMax]}
                  tickCount={2}
                  allowDecimals={false}
                  width={34}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: '#cbd5e1' }}
                  formatter={(value) => [Number(value), 'Missions']}
                />
                <Bar
                  dataKey="missions"
                  name="Completed"
                  fill="#e63955"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
            {!hasMissionData && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-2">
                <span className="rounded-md border border-white/[0.07] bg-[#0d1422]/90 px-2.5 py-1.5 text-[9px] text-slate-500">
                  No completed missions yet
                </span>
              </div>
            )}
          </div>
        </article>

        <article className="overflow-hidden rounded-xl border border-white/[0.07] bg-card">
          <PanelHeading
            title="Progress by cybersecurity domain"
            detail="Completed and in-progress mission records"
            metric={`${state.completedMissions.length} completed`}
          />
          <div className="relative h-[258px] px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={domainChartData}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
                barGap={2}
                barCategoryGap={10}
              >
                <CartesianGrid stroke="rgba(148,163,184,0.08)" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, domainAxisMax]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#718096', fontSize: 9 }}
                  tickCount={2}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="domainLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 9 }}
                  width={174}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: '#cbd5e1' }}
                  formatter={(value, name) => [Number(value), name]}
                />
                <Legend
                  verticalAlign="bottom"
                  height={22}
                  iconType="circle"
                  iconSize={6}
                  wrapperStyle={{ color: '#94a3b8', fontSize: '9px' }}
                />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  stackId="missions"
                  fill="#22d3ee"
                  radius={[0, 3, 3, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="inProgress"
                  name="In progress"
                  stackId="missions"
                  fill="#e63955"
                  radius={[0, 3, 3, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
            {!hasDomainData && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5">
                <span className="rounded-md border border-white/[0.07] bg-[#0d1422]/90 px-2.5 py-1.5 text-[9px] text-slate-500">
                  Domain activity will appear here
                </span>
              </div>
            )}
          </div>
        </article>

        <article className="overflow-hidden rounded-xl border border-white/[0.07] bg-card">
          <PanelHeading
            title="Learning activity timeline"
            detail="Recent work recorded in your workspace"
            metric={`${recentActivity.length} events`}
          />
          {recentActivity.length === 0 ? (
            <div className="flex min-h-[214px] flex-col items-center justify-center px-6 py-8 text-center">
              <span className="mb-3 flex size-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-slate-500">
                <Activity size={16} />
              </span>
              <p className="text-[11px] font-medium text-slate-300">
                Nothing on your timeline yet
              </p>
              <p className="mt-1.5 max-w-xs text-[10px] leading-5 text-muted-foreground">
                Start a mission or record a session to create your first entry.
              </p>
            </div>
          ) : (
            <ol className="max-h-[258px] space-y-1 overflow-y-auto p-2.5">
              {recentActivity.map((entry) => {
                const Icon = activityIcons[entry.kind]
                return (
                  <li
                    key={entry.id}
                    className="flex items-start gap-3 rounded-lg px-2.5 py-3 hover:bg-white/[0.025]"
                  >
                    <span
                      className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg ${activityColors[entry.kind]}`}
                    >
                      <Icon size={13} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] font-medium text-slate-200">
                        {entry.title}
                      </p>
                      <p className="mt-1 text-[9px] text-muted-foreground">
                        {entry.description}
                      </p>
                    </div>
                    <time
                      className="shrink-0 pt-0.5 text-[9px] text-slate-500"
                      dateTime={entry.occurredAt}
                    >
                      {formatActivityTime(entry.occurredAt)}
                    </time>
                  </li>
                )
              })}
            </ol>
          )}
        </article>
      </div>

      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-white/[0.07] bg-card p-4">
          <div className="flex items-center gap-2">
            <FolderKanban size={14} className="text-purple" />
            <h3 className="text-[11px] font-semibold text-slate-200">
              Projects <span className="ml-1 text-slate-500">({state.projects.length})</span>
            </h3>
          </div>
          {state.projects.length === 0 ? (
            <p className="mt-3 text-[10px] text-muted-foreground">
              No projects added yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {state.projects.slice(0, 3).map((project) => (
                <li key={project.id} className="truncate text-[10px] text-slate-300">
                  {project.title}
                  <span className="ml-2 text-slate-500">{project.domain}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="rounded-xl border border-white/[0.07] bg-card p-4">
          <div className="flex items-center gap-2">
            <BookOpen size={14} className="text-blue" />
            <h3 className="text-[11px] font-semibold text-slate-200">
              Technical notes <span className="ml-1 text-slate-500">({state.technicalNotes.length})</span>
            </h3>
          </div>
          {state.technicalNotes.length === 0 ? (
            <p className="mt-3 text-[10px] text-muted-foreground">
              No notes created yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {state.technicalNotes.slice(0, 3).map((note) => (
                <li key={note.id} className="truncate text-[10px] text-slate-300">
                  {note.title}
                  <span className="ml-2 text-slate-500">{note.domain}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </section>
  )
}
