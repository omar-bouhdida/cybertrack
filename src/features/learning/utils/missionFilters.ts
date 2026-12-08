import type {
  LearningMission,
  LearningServiceSnapshot,
  MissionDifficulty,
  MissionStatus,
} from '@/features/learning/types'

export interface MissionFilters {
  search: string
  status: MissionStatus | 'all'
  domain: string
  difficulty: MissionDifficulty | 'all'
  phaseId: string
}

export function filterMissions(
  missions: LearningMission[],
  snapshot: LearningServiceSnapshot,
  filters: MissionFilters,
): LearningMission[] {
  const search = filters.search.trim().toLocaleLowerCase()

  return missions.filter((mission) => {
    const state = snapshot.missionStates[mission.id]
    if (!state) return false
    if (filters.status !== 'all' && state.status !== filters.status) return false
    if (filters.domain !== 'all' && mission.domain !== filters.domain) return false
    if (
      filters.difficulty !== 'all' &&
      mission.difficulty !== filters.difficulty
    ) {
      return false
    }
    if (filters.phaseId !== 'all' && mission.phaseId !== filters.phaseId) {
      return false
    }
    if (!search) return true

    const searchableText = [
      mission.title,
      mission.objective,
      mission.domain,
      mission.phaseId,
      ...mission.practicalTasks.map((task) => task.title),
      ...mission.tools,
      ...mission.instructions,
    ]
      .join(' ')
      .toLocaleLowerCase()

    return searchableText.includes(search)
  })
}
