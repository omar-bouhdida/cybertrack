import { useReducer } from 'react'
import { developmentDashboardData } from '@/features/command-center/data/developmentDashboardData'
import type {
  ActivityEntry,
  CommandCenterState,
  Project,
  StudySession,
  TechnicalNote,
} from '@/features/command-center/types'

type DashboardAction =
  | {
      type: 'start-mission'
      occurredAt: string
      activityId: string
    }
  | { type: 'add-project'; project: Project; activityId: string }
  | {
      type: 'add-study-session'
      session: StudySession
      activityId: string
    }
  | {
      type: 'add-technical-note'
      note: TechnicalNote
      activityId: string
    }

function prependActivity(
  state: CommandCenterState,
  entry: ActivityEntry,
): ActivityEntry[] {
  return [entry, ...state.activity]
}

function dashboardReducer(
  state: CommandCenterState,
  action: DashboardAction,
): CommandCenterState {
  switch (action.type) {
    case 'start-mission':
      if (state.missionStatus === 'in_progress') return state
      return {
        ...state,
        missionStatus: 'in_progress',
        activity: prependActivity(state, {
          id: action.activityId,
          kind: 'mission',
          title: developmentDashboardData.todayMission.title,
          description: `Mission #${developmentDashboardData.todayMission.number} started`,
          occurredAt: action.occurredAt,
        }),
      }
    case 'add-project':
      return {
        ...state,
        projects: [action.project, ...state.projects],
        activity: prependActivity(state, {
          id: action.activityId,
          kind: 'project',
          title: action.project.title,
          description: `Project added · ${action.project.domain}`,
          occurredAt: action.project.createdAt,
        }),
      }
    case 'add-study-session':
      return {
        ...state,
        studySessions: [action.session, ...state.studySessions],
        activity: prependActivity(state, {
          id: action.activityId,
          kind: 'study',
          title: 'Study session recorded',
          description: `${action.session.durationMinutes} min · ${action.session.domain}`,
          occurredAt: action.session.studiedAt,
        }),
      }
    case 'add-technical-note':
      return {
        ...state,
        technicalNotes: [action.note, ...state.technicalNotes],
        activity: prependActivity(state, {
          id: action.activityId,
          kind: 'note',
          title: action.note.title,
          description: `Technical note · ${action.note.domain}`,
          occurredAt: action.note.createdAt,
        }),
      }
  }
}

export function useCommandCenterData() {
  const [state, dispatch] = useReducer(
    dashboardReducer,
    developmentDashboardData.initialState,
  )

  return {
    state,
    startMission: (occurredAt = new Date().toISOString()) =>
      dispatch({
        type: 'start-mission',
        occurredAt,
        activityId: crypto.randomUUID(),
      }),
    addProject: (project: Project) =>
      dispatch({ type: 'add-project', project, activityId: crypto.randomUUID() }),
    addStudySession: (session: StudySession) =>
      dispatch({
        type: 'add-study-session',
        session,
        activityId: crypto.randomUUID(),
      }),
    addTechnicalNote: (note: TechnicalNote) =>
      dispatch({
        type: 'add-technical-note',
        note,
        activityId: crypto.randomUUID(),
      }),
  }
}
