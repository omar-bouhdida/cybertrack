import type {
  CybersecurityDomain,
  LearningMission,
  MissionDifficulty,
  ResourceLink,
} from '@/features/learning/types'

export interface MissionDraft {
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
  practicalTasks: string[]
  validationSteps: string[]
  expectedResults: string[]
  securityConcepts: string[]
  deliverables: string[]
  documentationRequirements: string[]
  resourceLinks: ResourceLink[]
}

export function buildMission(draft: MissionDraft): LearningMission {
  const slug = draft.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  return {
    ...draft,
    id: `day-${String(draft.dayNumber).padStart(3, '0')}-${slug}`,
    practicalTasks: draft.practicalTasks.map((title, index) => ({
      id: `d${draft.dayNumber}-task-${index + 1}`,
      title,
    })),
  }
}
