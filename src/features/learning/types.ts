export const cybersecurityDomains = [
  'Linux Security',
  'Cybersecurity Foundations',
  'Networking',
  'Penetration Testing',
  'Active Directory',
  'AI Security',
  'SOC & Blue Team',
  'Digital Forensics',
  'Azure Cloud Security',
] as const

export type CybersecurityDomain = (typeof cybersecurityDomains)[number]

export type MissionDifficulty = 'Beginner' | 'Intermediate' | 'Advanced'

export type MissionStatus =
  | 'available'
  | 'in_progress'
  | 'completed'
  | 'skipped'

export interface ResourceLink {
  label: string
  url: string
}

export interface LearningPhase {
  id: string
  order: number
  month: string
  year: number
  title: string
  description: string
  learningObjectives: string[]
  technicalSubjects: string[]
  requiredTools: string[]
  practicalExercises: string[]
  tryHackMeResources: ResourceLink[]
  associatedProjects: string[]
  monthlyDeliverables: string[]
  completionCriteria: string[]
  scheduledMissionCount: number
}

export interface MissionTask {
  id: string
  title: string
}

export interface LearningMission {
  id: string
  dayNumber: number
  phaseId: string
  title: string
  domain: CybersecurityDomain
  difficulty: MissionDifficulty
  estimatedDurationMinutes: number
  objective: string
  prerequisites: string[]
  tools: string[]
  environmentSetup: string
  starterData?: string
  instructions: string[]
  practicalTasks: MissionTask[]
  validationSteps: string[]
  expectedResults: string[]
  securityConcepts: string[]
  deliverables: string[]
  documentationRequirements: string[]
  resourceLinks: ResourceLink[]
}

export interface CurriculumSlot {
  dayNumber: number
  scheduledDate: string
  phaseId: string
  missionId: string | null
}

export interface EvidenceLink {
  id: string
  title: string
  url: string
  addedAt: string
}

export interface MissionUserState {
  status: MissionStatus
  completedTaskIds: string[]
  elapsedSeconds: number
  timerStartedAt: number | null
  personalNotes: string
  evidenceLinks: EvidenceLink[]
}

export interface LearningServiceSnapshot {
  missionStates: Record<string, MissionUserState>
}

export interface MissionProgressSummary {
  total: number
  authored: number
  completed: number
  inProgress: number
  available: number
  skipped: number
  unwritten: number
  completionPercent: number
}

export interface PhaseProgress {
  phaseId: string
  completed: number
  inProgress: number
  completionPercent: number
}

export type ServiceResult =
  | { success: true }
  | { success: false; error: string }

export interface LearningService {
  getSnapshot(): LearningServiceSnapshot
  subscribe(listener: () => void): () => void
  getPhases(): LearningPhase[]
  getPhase(phaseId: string): LearningPhase | undefined
  getMissions(): LearningMission[]
  getMission(missionId: string): LearningMission | undefined
  getCurriculumSlots(): CurriculumSlot[]
  startMission(missionId: string): ServiceResult
  skipMission(missionId: string): ServiceResult
  restoreMission(missionId: string): ServiceResult
  toggleTask(missionId: string, taskId: string): ServiceResult
  completeMission(missionId: string): ServiceResult
  setPersonalNotes(missionId: string, notes: string): ServiceResult
  startTimer(missionId: string): ServiceResult
  stopTimer(missionId: string): ServiceResult
  resetTimer(missionId: string): ServiceResult
  addEvidenceLink(
    missionId: string,
    title: string,
    url: string,
  ): ServiceResult
  removeEvidenceLink(missionId: string, evidenceId: string): ServiceResult
}
