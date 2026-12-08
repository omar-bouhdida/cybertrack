import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  developmentLearningService as service,
  getElapsedMissionSeconds,
} from '@/features/learning/services/developmentLearningService'
import type { LearningServiceSnapshot } from '@/features/learning/types'
import { filterMissions, type MissionFilters } from '@/features/learning/utils/missionFilters'

function missionForDay(dayNumber: number) {
  const mission = service
    .getMissions()
    .find((candidate) => candidate.dayNumber === dayNumber)

  if (!mission) throw new Error(`Missing mission for day ${dayNumber}`)
  return mission
}

function filters(overrides: Partial<MissionFilters> = {}): MissionFilters {
  return {
    search: '',
    status: 'all',
    domain: 'all',
    difficulty: 'all',
    phaseId: 'all',
    ...overrides,
  }
}

describe('mission workflows', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts a mission and notifies subscribers', () => {
    const mission = missionForDay(1)
    const listener = vi.fn()
    const unsubscribe = service.subscribe(listener)

    expect(service.startMission(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id].status).toBe(
      'in_progress',
    )
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
  })

  it('requires every practical task before completing a mission', () => {
    const mission = missionForDay(2)

    expect(service.completeMission(mission.id)).toEqual({
      success: false,
      error: 'Complete every practical task before finishing this mission.',
    })

    for (const task of mission.practicalTasks.slice(0, 2)) {
      expect(service.toggleTask(mission.id, task.id)).toEqual({ success: true })
    }
    expect(
      service.getSnapshot().missionStates[mission.id].completedTaskIds,
    ).toHaveLength(2)
    expect(service.completeMission(mission.id).success).toBe(false)

    for (const task of mission.practicalTasks.slice(2)) {
      expect(service.toggleTask(mission.id, task.id)).toEqual({ success: true })
    }

    expect(service.completeMission(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id].status).toBe(
      'completed',
    )
    expect(service.startMission(mission.id).success).toBe(false)
    expect(
      service.toggleTask(mission.id, mission.practicalTasks[0].id).success,
    ).toBe(false)
  })

  it('freezes a running timer when a mission is skipped and can be restored', () => {
    const mission = missionForDay(3)
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T10:00:00.000Z'))

    expect(service.startTimer(mission.id)).toEqual({ success: true })
    vi.advanceTimersByTime(2_500)
    expect(service.skipMission(mission.id)).toEqual({ success: true })

    const skippedState = service.getSnapshot().missionStates[mission.id]
    expect(skippedState.status).toBe('skipped')
    expect(skippedState.timerStartedAt).toBeNull()
    expect(skippedState.elapsedSeconds).toBe(2)
    expect(service.restoreMission(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id].status).toBe(
      'available',
    )
  })

  it('tracks elapsed time and resets the timer', () => {
    const mission = missionForDay(4)
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T10:00:00.000Z'))

    expect(service.startTimer(mission.id)).toEqual({ success: true })
    vi.advanceTimersByTime(3_200)
    expect(service.stopTimer(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id].elapsedSeconds).toBe(
      3,
    )

    expect(service.resetTimer(mission.id)).toEqual({ success: true })
    const resetState = service.getSnapshot().missionStates[mission.id]
    expect(resetState.elapsedSeconds).toBe(0)
    expect(resetState.timerStartedAt).toBeNull()
  })

  it('handles a zero-duration timer without adding elapsed seconds', () => {
    const mission = missionForDay(8)
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T10:00:00.000Z'))

    expect(service.startTimer(mission.id)).toEqual({ success: true })
    expect(service.stopTimer(mission.id)).toEqual({ success: true })
    expect(service.getSnapshot().missionStates[mission.id].elapsedSeconds).toBe(
      0,
    )
    expect(
      getElapsedMissionSeconds(service.getSnapshot().missionStates[mission.id]),
    ).toBe(0)
  })

  it('saves notes and rejects notes over the documented limit', () => {
    const mission = missionForDay(5)
    const notes = 'Observation from the lab.'

    expect(service.setPersonalNotes(mission.id, notes)).toEqual({
      success: true,
    })
    expect(service.getSnapshot().missionStates[mission.id].personalNotes).toBe(
      notes,
    )
    expect(service.setPersonalNotes(mission.id, 'x'.repeat(5_001))).toEqual({
      success: false,
      error: 'Mission notes must be 5,000 characters or fewer.',
    })
    expect(service.setPersonalNotes(mission.id, 'x'.repeat(5_000)).success).toBe(
      true,
    )
  })

  it('validates, stores, and removes evidence links', () => {
    const mission = missionForDay(6)

    expect(service.addEvidenceLink(mission.id, ' ', 'https://example.com').success)
      .toBe(false)
    expect(service.addEvidenceLink(mission.id, 'Evidence', 'javascript:alert(1)'))
      .toEqual({
        success: false,
        error: 'Enter a valid http or https URL.',
      })
    expect(
      service.addEvidenceLink(mission.id, 'x'.repeat(121), 'https://example.com')
        .success,
    ).toBe(false)

    expect(
      service.addEvidenceLink(mission.id, ' Lab notes ', ' https://example.com '),
    ).toEqual({ success: true })

    const [evidence] = service.getSnapshot().missionStates[mission.id].evidenceLinks
    expect(evidence).toMatchObject({
      title: 'Lab notes',
      url: 'https://example.com',
    })
    expect(service.removeEvidenceLink(mission.id, evidence.id)).toEqual({
      success: true,
    })
    expect(service.getSnapshot().missionStates[mission.id].evidenceLinks).toEqual(
      [],
    )
  })

  it('filters missions using state and curriculum metadata', () => {
    const mission = missionForDay(7)
    const missions = service.getMissions()
    const currentSnapshot = service.getSnapshot()
    const missionStates: LearningServiceSnapshot['missionStates'] = {}
    for (const candidate of missions) {
      missionStates[candidate.id] = {
        ...currentSnapshot.missionStates[candidate.id],
        status: 'available',
      }
    }
    missionStates[mission.id].status = 'in_progress'
    const snapshot: LearningServiceSnapshot = { missionStates }
    const taskSearch = mission.practicalTasks[0].title

    expect(
      filterMissions(
        missions,
        snapshot,
        filters({
          status: 'in_progress',
          domain: mission.domain,
          difficulty: mission.difficulty,
          phaseId: mission.phaseId,
          search: taskSearch,
        }),
      ).map((candidate) => candidate.id),
    ).toEqual([mission.id])
  })
})
