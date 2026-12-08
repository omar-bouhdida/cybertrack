import type { DevelopmentDashboardData } from '@/features/command-center/types'

export const developmentDashboardData: DevelopmentDashboardData = {
  totalMissionCount: 100,
  todayMission: {
    id: 'linux-foundations-01',
    number: 1,
    title: 'Linux Filesystem Permissions & Least Privilege',
    domain: 'Linux Security & Foundations',
    difficulty: 'Beginner',
    durationMinutes: 35,
    objectives: [
      'Explain how Linux owner, group, and other permission bits work.',
      'Inspect file permissions with standard system tools.',
      'Apply least-privilege permissions to a practice directory.',
    ],
  },
  phases: [
    {
      id: 'linux-foundations',
      month: 'December',
      title: 'Linux Security & Foundations',
      domain: 'Linux Security & Foundations',
      progressPercent: 0,
    },
    {
      id: 'pentest-active-directory',
      month: 'January',
      title: 'Penetration Testing & Active Directory',
      domain: 'Penetration Testing & Active Directory',
      progressPercent: 0,
    },
    {
      id: 'ai-security',
      month: 'February',
      title: 'AI & Agentic AI Security',
      domain: 'AI & Agentic AI Security',
      progressPercent: 0,
    },
    {
      id: 'soc-digital-forensics',
      month: 'March',
      title: 'SOC, Blue Team & Digital Forensics',
      domain: 'SOC, Blue Team & Digital Forensics',
      progressPercent: 0,
    },
    {
      id: 'azure-cloud-security',
      month: 'April',
      title: 'Azure Cloud Security',
      domain: 'Azure Cloud Security',
      progressPercent: 0,
    },
  ],
  initialState: {
    missionStatus: 'planned',
    studySessions: [],
    projects: [],
    technicalNotes: [],
    completedMissions: [],
    activity: [],
  },
}
