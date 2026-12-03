import {
  Activity,
  BookOpen,
  Bot,
  Bug,
  Cloud,
  Compass,
  Crosshair,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Settings,
  Shield,
  Target,
  type LucideIcon,
} from 'lucide-react'

export interface NavigationItem {
  label: string
  path: string
  description: string
  icon: LucideIcon
  group: 'workspace' | 'learning' | 'operations' | 'system'
}

export const navigationItems: NavigationItem[] = [
  {
    label: 'Command Center',
    path: '/',
    description: 'Your personal security learning and operations overview.',
    icon: LayoutDashboard,
    group: 'workspace',
  },
  {
    label: 'My Roadmap',
    path: '/roadmap',
    description: 'Organize your learning goals and next steps.',
    icon: Compass,
    group: 'learning',
  },
  {
    label: 'Daily Missions',
    path: '/missions',
    description: 'A focused space for your daily security practice.',
    icon: Target,
    group: 'learning',
  },
  {
    label: 'TryHackMe Tracker',
    path: '/tryhackme',
    description: 'Keep your hands-on platform learning in one place.',
    icon: Crosshair,
    group: 'learning',
  },
  {
    label: 'Project Arsenal',
    path: '/arsenal',
    description: 'Catalog tools and projects you are exploring.',
    icon: Bug,
    group: 'learning',
  },
  {
    label: 'Offensive Security',
    path: '/offensive-security',
    description: 'A dedicated workspace for offensive security study.',
    icon: Shield,
    group: 'operations',
  },
  {
    label: 'AI Security Lab',
    path: '/ai-security',
    description: 'Track your AI security research and experiments.',
    icon: Bot,
    group: 'operations',
  },
  {
    label: 'SOC & Blue Team',
    path: '/soc-blue-team',
    description: 'Keep blue team learning and notes organized.',
    icon: Activity,
    group: 'operations',
  },
  {
    label: 'Cloud Security',
    path: '/cloud-security',
    description: 'A home for your cloud security learning journey.',
    icon: Cloud,
    group: 'operations',
  },
  {
    label: 'My Laboratory',
    path: '/laboratory',
    description: 'Document your local lab setup and experiments.',
    icon: FlaskConical,
    group: 'operations',
  },
  {
    label: 'Knowledge Base',
    path: '/knowledge-base',
    description: 'Collect concepts, references, and personal notes.',
    icon: BookOpen,
    group: 'workspace',
  },
  {
    label: 'Documentation',
    path: '/documentation',
    description: 'Project guides and workspace documentation.',
    icon: FileText,
    group: 'workspace',
  },
  {
    label: 'Analytics',
    path: '/analytics',
    description: 'Review learning activity once you have data to analyze.',
    icon: Activity,
    group: 'workspace',
  },
  {
    label: 'Settings',
    path: '/settings',
    description: 'Manage your personal workspace preferences.',
    icon: Settings,
    group: 'system',
  },
]

export const navigationGroups = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'learning', label: 'Learning' },
  { id: 'operations', label: 'Domains' },
  { id: 'system', label: 'System' },
] as const
