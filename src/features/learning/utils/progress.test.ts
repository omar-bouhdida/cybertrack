import { describe, expect, it } from 'vitest'
import { developmentMissions } from '@/features/learning/data/developmentMissions'
import type {
  LearningServiceSnapshot,
  MissionStatus,
  MissionUserState,
} from '@/features/learning/types'
import {
  calculateMissionProgress,
  calculatePhaseProgress,
} from '@/features/learning/utils/progress'

function createSnapshot(
  statusByMissionId: Record<string, MissionStatus> = {},
): LearningServiceSnapshot {
  const missionStates: LearningServiceSnapshot['missionStates'] = {}

  for (const mission of developmentMissions) {
    const state: MissionUserState = {
      status: statusByMissionId[mission.id] ?? 'available',
      startedAt: null,
      completedAt: null,
      completedTaskIds: [],
      elapsedSeconds: 0,
      timerStartedAt: null,
      personalNotes: '',
      evidenceLinks: [],
    }
    missionStates[mission.id] = state
  }

  return { missionStates }
}

describe('learning progress calculations', () => {
  it('calculates overall completion and mission status totals', () => {
    const snapshot = createSnapshot({
      'day-001-linux-permissions': 'completed',
      'day-002-linux-identities': 'in_progress',
      'day-003-linux-host-baseline': 'skipped',
    })

    expect(calculateMissionProgress(snapshot)).toEqual({
      total: 100,
      authored: 100,
      completed: 1,
      inProgress: 1,
      available: 97,
      skipped: 1,
      unwritten: 0,
      completionPercent: 1,
    })
  })

  it('calculates per-phase completion and in-progress mission counts', () => {
    const snapshot = createSnapshot({
      'day-001-linux-permissions': 'completed',
      'day-002-linux-identities': 'completed',
      'day-003-linux-host-baseline': 'in_progress',
    })

    const phaseProgress = calculatePhaseProgress(snapshot)
    expect(phaseProgress).toHaveLength(5)
    expect(phaseProgress[0]).toEqual({
      phaseId: 'linux-foundations',
      completed: 2,
      inProgress: 1,
      completionPercent: 10,
    })
    expect(phaseProgress.slice(1).every((phase) => phase.completionPercent === 0))
      .toBe(true)
  })
})
