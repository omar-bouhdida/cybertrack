import type { LearningPhase } from '@/features/learning/types'

export const learningPhases: LearningPhase[] = [
  {
    id: 'linux-foundations',
    order: 1,
    month: 'December',
    year: 2026,
    title: 'Linux Security & Cybersecurity Foundations',
    description:
      'Build a dependable command-line and security foundation. Learn how Linux permissions, accounts, services, and logs support a secure host, then practice documenting a baseline in an isolated virtual machine.',
    learningObjectives: [
      'Navigate a Linux environment and explain common filesystem locations.',
      'Apply least-privilege ownership and permissions to files and directories.',
      'Review local accounts, running services, and security-relevant logs.',
      'Explain core security principles including confidentiality, integrity, and availability.',
      'Record repeatable findings with clear evidence and remediation notes.',
    ],
    technicalSubjects: [
      'Linux filesystem, users, groups, sudo, and permissions',
      'Processes, services, package updates, and host baselines',
      'TCP/IP, ports, DNS, and local service visibility',
      'Authentication, audit logs, hashes, and evidence handling',
      'Security fundamentals, risk, and responsible lab practice',
    ],
    requiredTools: [
      'Ubuntu or another supported Linux virtual machine',
      'VirtualBox or an equivalent local hypervisor',
      'Linux shell utilities and a text editor',
      'Git for versioning notes and configuration examples',
      'TryHackMe account (optional)',
    ],
    practicalExercises: [
      'Create a disposable Linux VM and document its initial configuration.',
      'Review sample account and permission settings; propose least-privilege corrections.',
      'Inspect local listening services and explain which are expected in the lab.',
      'Review authentication logs and record a short, evidence-based timeline.',
    ],
    tryHackMeResources: [
      {
        label: 'Linux Fundamentals Part 1',
        url: 'https://tryhackme.com/room/linuxfundamentals1',
      },
      {
        label: 'Linux Fundamentals Part 2',
        url: 'https://tryhackme.com/room/linuxfundamentals2',
      },
    ],
    associatedProjects: [
      'Linux workstation security baseline',
      'Personal command-line and security glossary',
    ],
    monthlyDeliverables: [
      'A concise Linux host-hardening checklist with rationale.',
      'A permission and account audit of the disposable lab VM.',
      'A short security fundamentals reference in the Knowledge Base.',
    ],
    completionCriteria: [
      'Complete all 20 scheduled December missions and their task checklists.',
      'Demonstrate the expected permission and account changes in the disposable VM.',
      'Submit the host baseline with evidence and rollback notes.',
    ],
    scheduledMissionCount: 20,
  },
  {
    id: 'pentest-active-directory',
    order: 2,
    month: 'January',
    year: 2027,
    title: 'Penetration Testing & Active Directory',
    description:
      'Learn the structure of an authorized security assessment and the fundamentals of enterprise identity. Activities stay within a local training lab and emphasize scope, observation, evidence, and remediation rather than exploitation of real systems.',
    learningObjectives: [
      'Write clear rules of engagement and distinguish authorized assets from out-of-scope systems.',
      'Describe a safe assessment lifecycle from planning through reporting.',
      'Explain domains, users, groups, computers, and policy in Active Directory.',
      'Interpret a supplied identity or asset inventory without interacting with external targets.',
      'Translate observations into prioritized, actionable defensive recommendations.',
    ],
    technicalSubjects: [
      'Assessment scope, authorization, safety controls, and reporting',
      'Network and service inventory in an isolated lab',
      'Active Directory objects, groups, authentication, and Group Policy',
      'Identity lifecycle, privileged access, and common configuration risks',
      'Evidence quality, severity, and remediation validation',
    ],
    requiredTools: [
      'A disposable, isolated Windows evaluation lab or supplied diagrams',
      'Windows Event Viewer and built-in identity administration tools',
      'A network diagram or asset-inventory worksheet',
      'A report template and evidence log',
      'TryHackMe account (optional)',
    ],
    practicalExercises: [
      'Draft a rules-of-engagement sheet for a fictional, explicitly authorized lab.',
      'Map a supplied Active Directory diagram and identify trust boundaries.',
      'Review a sample group and policy inventory for least-privilege concerns.',
      'Write a concise finding with impact, evidence, and a defensive remediation.',
    ],
    tryHackMeResources: [
      {
        label: 'Intro to Offensive Security',
        url: 'https://tryhackme.com/room/introtooffensivesecurity',
      },
      {
        label: 'Intro to Active Directory',
        url: 'https://tryhackme.com/room/introtoad',
      },
    ],
    associatedProjects: [
      'Authorized assessment rules-of-engagement template',
      'Active Directory identity review and hardening brief',
    ],
    monthlyDeliverables: [
      'A signed-off sample scope and safety checklist for the local lab.',
      'An annotated identity map based on provided sample data.',
      'A defensive assessment report with prioritized recommendations.',
    ],
    completionCriteria: [
      'Complete all 20 scheduled January missions within explicit authorization and lab boundaries.',
      'Correctly explain the supplied directory relationships and access boundaries.',
      'Deliver a report whose evidence and recommendations are independently reviewable.',
    ],
    scheduledMissionCount: 20,
  },
  {
    id: 'ai-agentic-security',
    order: 3,
    month: 'February',
    year: 2027,
    title: 'AI & Agentic AI Security',
    description:
      'Study how to assess and design safer AI-enabled applications. Use synthetic data and paper-based scenarios to explore trust boundaries, data handling, tool permissions, and human oversight without connecting to external models or executing agent actions.',
    learningObjectives: [
      'Identify trust boundaries and sensitive data flows in an AI application.',
      'Recognize common LLM application risks and map them to mitigations.',
      'Design least-privilege tool access and approval gates for an AI agent.',
      'Evaluate an AI feature using synthetic, non-sensitive test cases.',
      'Document limitations, residual risks, and a human escalation path.',
    ],
    technicalSubjects: [
      'LLM application architecture and threat modeling',
      'Prompt injection and untrusted input handling (conceptual analysis)',
      'Data minimization, privacy, output handling, and logging',
      'Agent tool permissions, action boundaries, and human approval',
      'Evaluation plans, safety cases, and incident response',
    ],
    requiredTools: [
      'A diagramming tool or threat-model worksheet',
      'Synthetic sample data with no personal or production information',
      'OWASP Top 10 for LLM Applications',
      'NIST AI Risk Management Framework references',
      'A local text editor (no external model API required)',
    ],
    practicalExercises: [
      'Threat-model a fictional support assistant using a supplied data-flow diagram.',
      'Review synthetic test cases and classify unsafe trust-boundary assumptions.',
      'Design an allowlisted, human-approved tool contract on paper.',
      'Write an AI feature evaluation plan with measurable acceptance criteria.',
    ],
    tryHackMeResources: [
      {
        label: 'TryHackMe learning library',
        url: 'https://tryhackme.com/',
      },
    ],
    associatedProjects: [
      'AI assistant threat model and data-flow diagram',
      'Agent tool authorization and human-approval design',
    ],
    monthlyDeliverables: [
      'A threat model with assets, trust boundaries, and mitigations.',
      'A least-privilege tool-access design for a fictional agent.',
      'A reusable AI feature evaluation checklist using synthetic data.',
    ],
    completionCriteria: [
      'Complete all 20 scheduled February missions and their review questions.',
      'Show how the proposed controls reduce identified risks.',
      'Document remaining assumptions and a safe escalation path.',
    ],
    scheduledMissionCount: 20,
  },
  {
    id: 'soc-blue-team-forensics',
    order: 4,
    month: 'March',
    year: 2027,
    title: 'SOC, Blue Team & Digital Forensics',
    description:
      'Build defensive monitoring and investigation skills using synthetic event data and read-only forensic exercises. Practice triage, timelines, detection logic, evidence integrity, and clear incident handoffs.',
    learningObjectives: [
      'Normalize event details and establish a defensible incident timeline.',
      'Triage an alert by validating context, scope, and evidence quality.',
      'Write a simple detection hypothesis and test it against synthetic logs.',
      'Describe forensic acquisition and chain-of-custody requirements.',
      'Communicate findings and recommended containment steps clearly.',
    ],
    technicalSubjects: [
      'SIEM concepts, event fields, alert triage, and escalation',
      'Windows and Linux audit events',
      'Detection logic, false positives, and validation',
      'Forensic integrity, hashes, timelines, and chain of custody',
      'Incident documentation and after-action review',
    ],
    requiredTools: [
      'Synthetic JSON or CSV security-event samples',
      'Spreadsheet or a local log viewer',
      'A SIEM training environment (optional)',
      'A file hashing utility for supplied evidence files',
      'A case-notes and chain-of-custody template',
    ],
    practicalExercises: [
      'Build an incident timeline from a supplied synthetic event bundle.',
      'Triage a fictional alert and state what evidence would change the assessment.',
      'Create and test a detection hypothesis against the sample log set.',
      'Record hashes and custody details for a supplied, inert evidence file.',
    ],
    tryHackMeResources: [
      {
        label: 'TryHackMe learning library',
        url: 'https://tryhackme.com/',
      },
    ],
    associatedProjects: [
      'Synthetic SOC alert-triage playbook',
      'Digital evidence handling and case-notes template',
    ],
    monthlyDeliverables: [
      'A timestamped investigation timeline and evidence register.',
      'A detection note with test cases and known limitations.',
      'A concise incident handoff and after-action summary.',
    ],
    completionCriteria: [
      'Complete all 20 scheduled March missions and document the evidence trail.',
      'Reproduce the timeline from the supplied data without adding assumptions.',
      'Explain the detection logic and its false-positive limitations.',
    ],
    scheduledMissionCount: 20,
  },
  {
    id: 'azure-cloud-security',
    order: 5,
    month: 'April',
    year: 2027,
    title: 'Azure Cloud Security',
    description:
      'Learn foundational cloud security through architecture reviews and, optionally, a restricted personal sandbox. Focus on identity, secure configuration, logging, governance, and responsible cleanup.',
    learningObjectives: [
      'Explain shared responsibility and identify Azure control boundaries.',
      'Design least-privilege access using role and identity concepts.',
      'Review storage and network configuration against a security baseline.',
      'Describe the purpose of cloud activity logs and security recommendations.',
      'Produce a secure reference architecture with cost and cleanup notes.',
    ],
    technicalSubjects: [
      'Azure identity, Entra ID, role-based access, and privileged access',
      'Resource organization, policy, and governance',
      'Storage security, network boundaries, and encryption concepts',
      'Activity logs, Defender for Cloud, and alert ownership',
      'Cloud shared responsibility, cost controls, and resource lifecycle',
    ],
    requiredTools: [
      'Microsoft Learn sandbox or a personal Azure subscription with a budget limit',
      'Azure portal read-only exercises and supplied architecture diagrams',
      'Microsoft Cloud Security Benchmark references',
      'A secure configuration review checklist',
      'TryHackMe account (optional)',
    ],
    practicalExercises: [
      'Map responsibilities across a supplied Azure architecture.',
      'Review sample role assignments and propose least-privilege alternatives.',
      'Assess a fictional storage configuration against a checklist.',
      'Create an activity-log review plan and a resource cleanup checklist.',
    ],
    tryHackMeResources: [
      {
        label: 'TryHackMe learning library',
        url: 'https://tryhackme.com/',
      },
    ],
    associatedProjects: [
      'Azure secure-by-default reference architecture',
      'Cloud identity and configuration review checklist',
    ],
    monthlyDeliverables: [
      'A cloud architecture diagram with identity and logging boundaries.',
      'A prioritized configuration review with remediation notes.',
      'A cost-aware sandbox setup and verified cleanup checklist.',
    ],
    completionCriteria: [
      'Complete all 20 scheduled April missions and their task checklists.',
      'Explain the security boundary and identity choices in the architecture.',
      'Verify that temporary lab resources are removed or safely retained.',
    ],
    scheduledMissionCount: 20,
  },
]

export function getPhaseById(phaseId: string): LearningPhase | undefined {
  return learningPhases.find((phase) => phase.id === phaseId)
}
