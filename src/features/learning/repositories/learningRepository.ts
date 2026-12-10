export type DatabaseMissionStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'skipped'
  | 'needs_review'

export interface MissionProgressRecord {
  missionId: string
  status: DatabaseMissionStatus
  startedAt: string | null
  completedAt: string | null
  updatedAt: string
}

export interface MissionProgressWrite {
  missionId: string
  status: Exclude<DatabaseMissionStatus, 'needs_review'>
  startedAt: string | null
  completedAt: string | null
  expectedUpdatedAt: string | null
}

export type LearningRepositoryErrorKind =
  | 'network'
  | 'authentication'
  | 'database'
  | 'conflict'
  | 'aborted'

export class LearningRepositoryError extends Error {
  readonly kind: LearningRepositoryErrorKind
  readonly databaseCode: string | undefined

  constructor(
    message: string,
    kind: LearningRepositoryErrorKind,
    databaseCode?: string,
  ) {
    super(message)
    this.name = 'LearningRepositoryError'
    this.kind = kind
    this.databaseCode = databaseCode
  }
}

export interface LearningRepository {
  fetchMissionProgress(
    missionId: string,
    signal: AbortSignal,
  ): Promise<MissionProgressRecord | null>
  fetchAllMissionProgress(
    missionIds: readonly string[],
    signal: AbortSignal,
  ): Promise<MissionProgressRecord[]>
  saveMissionProgress(
    progress: MissionProgressWrite,
    signal: AbortSignal,
  ): Promise<MissionProgressRecord | null>
}
