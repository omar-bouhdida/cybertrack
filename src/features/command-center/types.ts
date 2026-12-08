export const learningDomains = [
  'Linux Security & Foundations',
  'Penetration Testing & Active Directory',
  'AI & Agentic AI Security',
  'SOC, Blue Team & Digital Forensics',
  'Azure Cloud Security',
] as const

export type LearningDomain = (typeof learningDomains)[number]

export type MissionStatus = 'planned' | 'in_progress'

export type ActivityKind = 'mission' | 'project' | 'study' | 'note'

export interface TodayMission {
  id: string
  number: number
  title: string
  domain: LearningDomain
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  durationMinutes: number
  objectives: string[]
}

export interface LearningPhase {
  id: string
  month: string
  title: string
  domain: LearningDomain
  progressPercent: number
}

export interface StudySession {
  id: string
  domain: LearningDomain
  durationMinutes: number
  studiedAt: string
  notes: string
}

export interface Project {
  id: string
  title: string
  domain: LearningDomain
  summary: string
  createdAt: string
}

export interface TechnicalNote {
  id: string
  title: string
  domain: LearningDomain
  content: string
  createdAt: string
}

export interface CompletedMission {
  id: string
  missionId: string
  number: number
  title: string
  domain: LearningDomain
  completedAt: string
}

export interface ActivityEntry {
  id: string
  kind: ActivityKind
  title: string
  description: string
  occurredAt: string
}

export interface CommandCenterState {
  missionStatus: MissionStatus
  studySessions: StudySession[]
  projects: Project[]
  technicalNotes: TechnicalNote[]
  completedMissions: CompletedMission[]
  activity: ActivityEntry[]
}

export interface DevelopmentDashboardData {
  totalMissionCount: number
  todayMission: TodayMission
  phases: LearningPhase[]
  initialState: CommandCenterState
}
