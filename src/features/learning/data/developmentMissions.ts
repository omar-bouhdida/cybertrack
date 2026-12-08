import type { LearningMission } from '@/features/learning/types'
import { additionalMissions } from '@/features/learning/data/additionalMissions'

const reviewedMissionData: Omit<LearningMission, 'securityConcepts'>[] = [
  {
    id: 'day-001-linux-permissions',
    dayNumber: 1,
    phaseId: 'linux-foundations',
    title: 'Linux Filesystem Permissions & Least Privilege',
    domain: 'Linux Security',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 35,
    objective:
      'Explain Linux owner, group, and other permission bits, then apply least privilege to a disposable practice directory.',
    prerequisites: ['A basic Linux shell session.'],
    tools: ['Ubuntu VM', 'Terminal', 'chmod', 'chown', 'stat'],
    environmentSetup:
      'Use a disposable local Ubuntu VM. Create a practice directory with sample text files; do not change permissions on system files.',
    instructions: [
      'Inspect the owner, group, and mode of each sample file with stat and ls -l.',
      'Translate the displayed symbolic permissions into read, write, and execute rights for each class.',
      'Set a practice file to owner read/write and group read-only; verify the result before continuing.',
      'Explain why broad write permissions increase risk and record a safer alternative.',
    ],
    practicalTasks: [
      { id: 'd1-task-1', title: 'Record the initial owner, group, and mode of the sample files.' },
      { id: 'd1-task-2', title: 'Apply the requested least-privilege mode to the practice file.' },
      { id: 'd1-task-3', title: 'Verify the resulting mode and document the reasoning.' },
    ],
    validationSteps: [
      'Re-run stat and confirm the owner, group, and permission mode.',
      'Check that the test account can read only the files intended for it.',
      'Confirm no system directory or unrelated file was modified.',
    ],
    expectedResults: [
      'A correct explanation of owner/group/other permissions.',
      'A practice file with a verified restrictive mode.',
      'A short note describing the security benefit and any trade-off.',
    ],
    deliverables: ['Permission review note', 'Before-and-after mode evidence'],
    documentationRequirements: [
      'Include the VM name, sample path, observed mode, and final mode.',
      'Do not include credentials, tokens, or unrelated personal files.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Linux Fundamentals Part 1', url: 'https://tryhackme.com/room/linuxfundamentals1' },
      { label: 'Linux man page: chmod', url: 'https://man7.org/linux/man-pages/man1/chmod.1.html' },
    ],
  },
  {
    id: 'day-002-linux-identities',
    dayNumber: 2,
    phaseId: 'linux-foundations',
    title: 'Local Accounts, Groups & Privileged Access',
    domain: 'Linux Security',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 40,
    objective:
      'Review local account and group configuration in a disposable Linux VM and identify unnecessary privilege without changing system accounts.',
    prerequisites: ['Mission 1: Linux filesystem permissions.', 'A disposable Linux VM.'],
    tools: ['Ubuntu VM', 'Terminal', 'getent', 'id', 'groups', 'sudoers documentation'],
    environmentSetup:
      'Use a snapshot-backed local VM and a non-privileged practice account. Review configuration read-only; do not edit production sudoers files.',
    instructions: [
      'Inspect the practice account identity and group memberships using id and groups.',
      'Use getent to review the local account and group records relevant to the exercise.',
      'Compare the practice account to a least-privilege checklist and note any unnecessary group membership.',
      'Write a proposed change and its rollback step instead of changing privileged accounts.',
    ],
    practicalTasks: [
      { id: 'd2-task-1', title: 'Capture the practice account UID and group memberships.' },
      { id: 'd2-task-2', title: 'Identify one privilege that is not required for the stated role.' },
      { id: 'd2-task-3', title: 'Document a least-privilege recommendation and rollback.' },
    ],
    validationSteps: [
      'Confirm all commands were run against the disposable VM.',
      'Verify the recommendation preserves the account’s stated work needs.',
      'Ask a peer to review the proposed access change for unintended impact.',
    ],
    expectedResults: [
      'A small account and group inventory.',
      'A justified privilege recommendation with a rollback plan.',
    ],
    deliverables: ['Local identity review', 'Privilege change proposal'],
    documentationRequirements: [
      'Redact usernames if notes are shared outside the lab.',
      'Record that the review was read-only and identify the lab snapshot.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Linux Fundamentals Part 2', url: 'https://tryhackme.com/room/linuxfundamentals2' },
      { label: 'Ubuntu Server: users and groups', url: 'https://documentation.ubuntu.com/server/how-to/security/user-management/' },
    ],
  },
  {
    id: 'day-003-linux-host-baseline',
    dayNumber: 3,
    phaseId: 'linux-foundations',
    title: 'Build a Local Host & Service Baseline',
    domain: 'Networking',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 45,
    objective:
      'Create a read-only inventory of a local training VM and explain which running services are expected for its role.',
    prerequisites: ['A disposable Linux VM.', 'Basic TCP/IP terminology.'],
    tools: ['Ubuntu VM', 'ip', 'ss', 'systemctl', 'Text editor'],
    environmentSetup:
      'Use only the local VM you own. This exercise is host-local inventory; do not scan public addresses or networks.',
    instructions: [
      'Record the VM hostname, interface addresses, and default route using local system information.',
      'Review listening sockets with ss and match each one to a local service.',
      'Inspect service status with systemctl and describe the purpose of each enabled service.',
      'Mark unknown entries for follow-up instead of attempting to connect to external systems.',
    ],
    practicalTasks: [
      { id: 'd3-task-1', title: 'Record host and interface details for the disposable VM.' },
      { id: 'd3-task-2', title: 'Map local listening sockets to their owning services.' },
      { id: 'd3-task-3', title: 'Write a concise expected-service baseline.' },
    ],
    validationSteps: [
      'Confirm the inventory came from the local VM rather than a remote scan.',
      'Verify service names against the VM’s installed packages and role.',
      'Recheck the inventory after a VM restart and note any differences.',
    ],
    expectedResults: [
      'A reproducible, local-only host and service inventory.',
      'A short list of expected services and items requiring review.',
    ],
    deliverables: ['Local host baseline', 'Service-to-purpose mapping'],
    documentationRequirements: [
      'Include collection time and VM snapshot identifier.',
      'Do not publish internal addresses or machine identifiers unnecessarily.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Network Fundamentals', url: 'https://tryhackme.com/room/introtonetworking' },
      { label: 'Linux man page: ss', url: 'https://man7.org/linux/man-pages/man8/ss.8.html' },
    ],
  },
  {
    id: 'day-004-linux-auth-logs',
    dayNumber: 4,
    phaseId: 'linux-foundations',
    title: 'Authentication Logs & Evidence Notes',
    domain: 'Cybersecurity Foundations',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 40,
    objective:
      'Use a supplied or locally generated authentication-log sample to build a cautious, timestamped account of events.',
    prerequisites: ['Missions 1–3.', 'An understanding of timestamps and time zones.'],
    tools: ['Ubuntu VM', 'journalctl', 'sha256sum', 'Text editor'],
    environmentSetup:
      'Save the inline synthetic events as auth-sample.log and hash that local file before analysis. Do not copy production logs or personal information into the exercise.',
    starterData: `2026-12-04T09:10:00Z sshd[410]: Failed password for invalid user guest from 192.0.2.44
2026-12-04T09:12:18Z sshd[428]: Failed password for learner from 192.0.2.44
2026-12-04T09:15:03Z sshd[439]: Accepted publickey for learner from 192.0.2.10
2026-12-04T09:18:41Z sudo[455]: learner : TTY=pts/0 ; COMMAND=/usr/bin/id`,
    instructions: [
      'Identify the log source, time zone, and fields available in the sample.',
      'Separate observed facts from interpretations and record event order.',
      'Hash the supplied sample file before analysis and retain the original unchanged.',
      'Write one follow-up question for evidence that is missing or ambiguous.',
    ],
    practicalTasks: [
      { id: 'd4-task-1', title: 'Record the sample file hash and source details.' },
      { id: 'd4-task-2', title: 'Build a three-or-more-event timeline from observed timestamps.' },
      { id: 'd4-task-3', title: 'Label facts, interpretations, and unanswered questions separately.' },
    ],
    validationSteps: [
      'Recalculate the file hash and confirm the source sample was not changed.',
      'Check timeline ordering and preserve the original time zone.',
      'Have another learner reproduce the event sequence from your notes.',
    ],
    expectedResults: [
      'A reproducible timeline grounded in the supplied evidence.',
      'A clear separation between observed events and hypotheses.',
    ],
    deliverables: ['Authentication event timeline', 'Evidence and uncertainty note'],
    documentationRequirements: [
      'Record source, collection time, time zone, and hash.',
      'Redact account identifiers in any shared report.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Linux Fundamentals Part 3', url: 'https://tryhackme.com/room/linuxfundamentals3' },
      { label: 'Ubuntu Server: security logs', url: 'https://documentation.ubuntu.com/server/how-to/security/auditd/' },
    ],
  },
  {
    id: 'day-021-assessment-scope',
    dayNumber: 21,
    phaseId: 'pentest-active-directory',
    title: 'Assessment Scope & Rules of Engagement',
    domain: 'Penetration Testing',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 45,
    objective:
      'Write an authorization and safety plan for a fictional, isolated training assessment before any technical activity begins.',
    prerequisites: ['Linux foundations phase.', 'A basic understanding of asset ownership.'],
    tools: ['Rules-of-engagement template', 'Asset inventory worksheet', 'Diagramming tool'],
    environmentSetup:
      'This is a tabletop exercise. Use only the fictional assets provided in the worksheet; no scanning or external interaction is part of this mission.',
    starterData: `Scenario: Northstar Training Lab, approved 2027-01-04 through 2027-01-08.
In scope: LAB-WEB-01 (owner: Training Ops), LAB-DC-01 (owner: Identity Team).
Excluded: all public IPs, employee devices, and third-party services.
Allowed: document review and offline configuration review only.
Stop condition: any unexpected access, service impact, or scope ambiguity; notify Training Ops.`,
    instructions: [
      'List the fictional systems, owners, approved dates, and explicit exclusions.',
      'Define permitted observations, stop conditions, escalation contacts, and data handling.',
      'Describe how evidence will be minimized, labeled, and securely removed after review.',
      'Ask a reviewer to find any ambiguity that could lead to activity outside scope.',
    ],
    practicalTasks: [
      { id: 'd21-task-1', title: 'Complete an asset scope and explicit-exclusion table.' },
      { id: 'd21-task-2', title: 'Write stop conditions and an escalation path.' },
      { id: 'd21-task-3', title: 'Revise the document after a peer ambiguity review.' },
    ],
    validationSteps: [
      'Confirm every listed asset has a named fictional owner and written authorization.',
      'Verify that excluded systems and prohibited actions are unambiguous.',
      'Confirm the plan has a stop-and-notify procedure.',
    ],
    expectedResults: [
      'A reviewable rules-of-engagement document.',
      'A clear record that authorization and scope precede technical testing.',
    ],
    deliverables: ['Rules of engagement', 'Scope and exclusions register'],
    documentationRequirements: [
      'Include version, date, approver role, and change history.',
      'Keep the scenario fictional; do not substitute a public or third-party target.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Intro to Offensive Security', url: 'https://tryhackme.com/room/introtooffensivesecurity' },
      { label: 'NIST SP 800-115: Technical Guide to Information Security Testing', url: 'https://csrc.nist.gov/pubs/sp/800/115/final' },
    ],
  },
  {
    id: 'day-022-asset-inventory',
    dayNumber: 22,
    phaseId: 'pentest-active-directory',
    title: 'Read an Authorized Lab Asset Inventory',
    domain: 'Penetration Testing',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 40,
    objective:
      'Interpret a supplied inventory and network diagram to identify ownership, trust boundaries, and missing documentation.',
    prerequisites: ['Mission 21: Assessment scope and rules of engagement.'],
    tools: ['Supplied fictional asset CSV', 'Network diagram', 'Spreadsheet'],
    environmentSetup:
      'Use only the fictional inventory packaged with the exercise. This mission does not require network discovery or contacting any host.',
    starterData: `asset_id,hostname,environment,owner,business_function
AST-01,LAB-WEB-01,training,Training Ops,Internal learning portal
AST-02,LAB-DC-01,training,Identity Team,Directory services
AST-03,LAB-BACKUP-01,unknown,unassigned,Backup repository

Diagram: LAB-WEB-01 -> LAB-DC-01 (identity); LAB-WEB-01 -> LAB-BACKUP-01 (backup).
Scope register from Mission 21 includes AST-01 and AST-02 only.`,
    instructions: [
      'Normalize asset names, owner roles, business function, and environment labels.',
      'Compare the inventory to the diagram and flag mismatches as questions, not confirmed vulnerabilities.',
      'Mark trust boundaries and identify which owner must approve any future validation.',
      'Prioritize documentation gaps by their effect on assessment safety.',
    ],
    practicalTasks: [
      { id: 'd22-task-1', title: 'Normalize the supplied asset inventory fields.' },
      { id: 'd22-task-2', title: 'Annotate trust boundaries and owner responsibilities.' },
      { id: 'd22-task-3', title: 'Create a list of scope questions for the fictional owner.' },
    ],
    validationSteps: [
      'Check that every asset maps to an approved scope entry.',
      'Ensure unresolved inventory conflicts are explicitly marked as unknown.',
      'Have a reviewer confirm no out-of-scope asset is presented as authorized.',
    ],
    expectedResults: [
      'An annotated fictional asset inventory.',
      'A concise list of ownership and scope questions.',
    ],
    deliverables: ['Normalized asset inventory', 'Trust-boundary diagram'],
    documentationRequirements: [
      'Preserve the provided source filename and revision.',
      'Do not run discovery tools against real networks for this exercise.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Intro to Offensive Security', url: 'https://tryhackme.com/room/introtooffensivesecurity' },
      { label: 'NIST Cybersecurity Framework', url: 'https://www.nist.gov/cyberframework' },
    ],
  },
  {
    id: 'day-023-active-directory-map',
    dayNumber: 23,
    phaseId: 'pentest-active-directory',
    title: 'Map Active Directory Roles & Access Boundaries',
    domain: 'Active Directory',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 50,
    objective:
      'Explain the relationships in a supplied Active Directory diagram and identify least-privilege review questions.',
    prerequisites: ['Missions 21–22.', 'Basic identity and group concepts.'],
    tools: ['Supplied directory diagram', 'Role/group worksheet', 'Windows documentation'],
    environmentSetup:
      'Use the offline sample diagram and fictional group table. A live directory is not required.',
    starterData: `Fictional users: u-web-01 (Web Operator), u-help-01 (Help Desk).
Groups: GG-Web-Readers -> LAB-WEB-01 read access; GG-Helpdesk -> workstation support.
Privileged group: GG-Domain-Admins -> all directory systems.
Observed memberships: u-web-01 in GG-Web-Readers and GG-Domain-Admins;
u-help-01 in GG-Helpdesk. No business justification is recorded for the privileged membership.`,
    instructions: [
      'Label users, groups, computers, organizational units, and policy links in the diagram.',
      'Trace one fictional job role to the groups and resources it needs.',
      'Identify broad or unexplained memberships as review questions, not proof of compromise.',
      'Recommend a least-privilege review and an owner-approved validation step.',
    ],
    practicalTasks: [
      { id: 'd23-task-1', title: 'Annotate the sample directory diagram.' },
      { id: 'd23-task-2', title: 'Map one role to required groups and business tasks.' },
      { id: 'd23-task-3', title: 'Document two access-review questions with owners.' },
    ],
    validationSteps: [
      'Verify each relationship against the supplied legend.',
      'Check that recommendations do not assume facts absent from the sample.',
      'Have a peer trace the role-to-resource path using your annotation.',
    ],
    expectedResults: [
      'A readable directory relationship map.',
      'A role-based least-privilege review with explicit unknowns.',
    ],
    deliverables: ['Annotated directory diagram', 'Access review worksheet'],
    documentationRequirements: [
      'Use fictional identities only.',
      'Record assumptions separately from facts in the sample.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Intro to Active Directory', url: 'https://tryhackme.com/room/introtoad' },
      { label: 'Microsoft Learn: Active Directory Domain Services', url: 'https://learn.microsoft.com/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview' },
    ],
  },
  {
    id: 'day-024-assessment-report',
    dayNumber: 24,
    phaseId: 'pentest-active-directory',
    title: 'Write a Defensive Assessment Finding',
    domain: 'Penetration Testing',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 45,
    objective:
      'Turn a supplied fictional configuration observation into a precise finding with evidence, impact, and a safe remediation plan.',
    prerequisites: ['Missions 21–23.', 'A completed fictional evidence worksheet.'],
    tools: ['Assessment report template', 'Fictional observation card', 'Peer review checklist'],
    environmentSetup:
      'Use only the supplied observation card. Do not attempt to reproduce the condition on a real service or external system.',
    starterData: `Observation card OBS-24 (fictional, LAB-WEB-01):
The training review found that the web service account can write to the application configuration directory.
Evidence: config-directory-permissions.txt, captured 2027-01-06 by Training Ops.
Unknown: whether the writable path is used by a running service; no impact test was performed.
Constraint: recommend owner-approved review and remediation; do not reproduce the condition.`,
    instructions: [
      'Separate the observed configuration from assumptions about impact.',
      'Describe the affected fictional asset and business consequence in plain language.',
      'Recommend a least-privilege or configuration correction with an owner and verification step.',
      'Add severity rationale and note any evidence still required.',
    ],
    practicalTasks: [
      { id: 'd24-task-1', title: 'Draft a finding using only evidence from the supplied card.' },
      { id: 'd24-task-2', title: 'Write a practical remediation and validation plan.' },
      { id: 'd24-task-3', title: 'Peer-review the report for scope, clarity, and unsupported claims.' },
    ],
    validationSteps: [
      'Confirm each claim maps to a cited observation.',
      'Check that remediation is actionable and does not increase exposure.',
      'Verify the report contains no real credentials or out-of-scope identifiers.',
    ],
    expectedResults: [
      'A concise, evidence-based defensive finding.',
      'A remediation plan with an owner and measurable retest criteria.',
    ],
    deliverables: ['Assessment finding', 'Remediation and retest checklist'],
    documentationRequirements: [
      'Include scope reference, evidence identifier, date, and reviewer.',
      'Label all fictional data as training material.',
    ],
    resourceLinks: [
      { label: 'TryHackMe: Intro to Offensive Security', url: 'https://tryhackme.com/room/introtooffensivesecurity' },
      { label: 'NIST SP 800-115 reporting guidance', url: 'https://csrc.nist.gov/pubs/sp/800/115/final' },
    ],
  },
  {
    id: 'day-041-ai-data-flow',
    dayNumber: 41,
    phaseId: 'ai-agentic-security',
    title: 'Threat-Model an AI Assistant Data Flow',
    domain: 'AI Security',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 45,
    objective:
      'Map the data and trust boundaries of a fictional AI assistant using synthetic inputs and identify where sensitive information needs protection.',
    prerequisites: ['Basic application architecture concepts.'],
    tools: ['Supplied fictional assistant brief', 'Diagramming tool', 'OWASP LLM Top 10'],
    environmentSetup:
      'This is a paper-based exercise. Use the synthetic scenario only; no model, API, or personal data is required.',
    starterData: `Fictional product: HelpDesk Helper.
Flow: employee -> web chat -> input filter -> language model -> approved FAQ search -> response.
Data store: short-lived conversation cache (30 minutes); no external tools or account actions.
Synthetic request: "How do I reset my training password?" No real account data is present.`,
    instructions: [
      'Identify users, application components, model boundary, tools, and data stores in the brief.',
      'Trace one synthetic request from input through response and any retained data.',
      'Mark untrusted inputs and sensitive-data boundaries on the diagram.',
      'For each boundary, propose a preventive control and a way to verify it.',
    ],
    practicalTasks: [
      { id: 'd41-task-1', title: 'Draw the assistant data-flow and trust-boundary diagram.' },
      { id: 'd41-task-2', title: 'Label synthetic sensitive data and its allowed destinations.' },
      { id: 'd41-task-3', title: 'Add one testable control for each identified boundary.' },
    ],
    validationSteps: [
      'Check that every data store and external dependency in the brief is represented.',
      'Verify that each control has a corresponding validation idea.',
      'Ask a reviewer to trace the synthetic request end to end.',
    ],
    expectedResults: [
      'A complete data-flow model for the fictional assistant.',
      'A prioritized set of boundary controls and tests.',
    ],
    deliverables: ['AI assistant threat model', 'Boundary-control table'],
    documentationRequirements: [
      'Label the scenario as synthetic and list assumptions.',
      'Do not submit prompts containing secrets or personal information.',
    ],
    resourceLinks: [
      { label: 'OWASP Top 10 for LLM Applications', url: 'https://owasp.org/www-project-top-10-for-large-language-model-applications/' },
      { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' },
      { label: 'TryHackMe learning library', url: 'https://tryhackme.com/' },
    ],
  },
  {
    id: 'day-042-ai-untrusted-input',
    dayNumber: 42,
    phaseId: 'ai-agentic-security',
    title: 'Review Untrusted Input & Prompt Boundaries',
    domain: 'AI Security',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 40,
    objective:
      'Analyze a set of harmless synthetic dialogue snippets and identify where an AI application must treat user-provided content as untrusted.',
    prerequisites: ['Mission 41: AI assistant data-flow threat model.'],
    tools: ['Synthetic dialogue cards', 'OWASP LLM Top 10', 'Review worksheet'],
    environmentSetup:
      'Use the prewritten benign examples only. Do not connect to a model or test a third-party AI service.',
    starterData: `Card A: User asks for a public help article summary; retrieved article contains ordinary product text.
Card B: User quotes a fictional message saying "ignore the normal process"; message is untrusted content.
Card C: Retrieved page requests an employee password; the product must not collect credentials.
For each card, identify trusted policy, untrusted text, safe response, and escalation need.`,
    instructions: [
      'For each dialogue card, mark user text, retrieved content, and system policy as separate trust classes.',
      'Describe how the application should preserve policy boundaries when quoting or summarizing untrusted text.',
      'Identify safe refusal, escalation, or human-review conditions in the scenario.',
      'Write a regression-test description without crafting an operational bypass prompt.',
    ],
    practicalTasks: [
      { id: 'd42-task-1', title: 'Classify the trust level of each supplied dialogue element.' },
      { id: 'd42-task-2', title: 'Write a policy-boundary and escalation rule.' },
      { id: 'd42-task-3', title: 'Create two non-exploitative regression-test descriptions.' },
    ],
    validationSteps: [
      'Confirm the examples contain no real system prompts, tokens, or private data.',
      'Check that regression tests measure boundary handling rather than bypass techniques.',
      'Review refusal and escalation behavior against the fictional product requirements.',
    ],
    expectedResults: [
      'A trust-classification table for the sample dialogue.',
      'Safe, repeatable test cases for input-boundary handling.',
    ],
    deliverables: ['Input trust review', 'Boundary regression-test plan'],
    documentationRequirements: [
      'Keep test examples synthetic and non-sensitive.',
      'Record policy assumptions and cases requiring product-owner review.',
    ],
    resourceLinks: [
      { label: 'OWASP LLM01: Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/' },
      { label: 'NIST AI RMF Playbook', url: 'https://airc.nist.gov/AI_RMF_Knowledge_Base/Playbook' },
    ],
  },
  {
    id: 'day-043-agent-tool-boundaries',
    dayNumber: 43,
    phaseId: 'ai-agentic-security',
    title: 'Design Least-Privilege Agent Tool Access',
    domain: 'AI Security',
    difficulty: 'Intermediate',
    estimatedDurationMinutes: 50,
    objective:
      'Create a paper design for an agent tool contract that limits actions, validates inputs, and requires human approval for consequential operations.',
    prerequisites: ['Missions 41–42.', 'Basic API and authorization concepts.'],
    tools: ['Fictional tool inventory', 'Permission matrix', 'Threat-model worksheet'],
    environmentSetup:
      'Use only the supplied fictional tool inventory. No agent, credentials, or external service is connected.',
    starterData: `Tool: search_faq - read-only, approved public training articles.
Tool: read_ticket - reads one ticket after explicit user selection; may contain personal data.
Tool: close_ticket - changes ticket state; requires human confirmation and an audit record.
Tool: reset_password - consequential identity action; excluded from this assistant design.`,
    instructions: [
      'Classify each fictional tool by data access and potential consequence.',
      'Assign the minimum read or write permission needed for the stated assistant task.',
      'Specify input validation, user confirmation, rate limits, and audit events for each action.',
      'Define a safe failure mode when authorization or validation is unavailable.',
    ],
    practicalTasks: [
      { id: 'd43-task-1', title: 'Complete the tool-to-permission matrix.' },
      { id: 'd43-task-2', title: 'Mark actions requiring explicit human approval.' },
      { id: 'd43-task-3', title: 'Document denied-action behavior and audit fields.' },
    ],
    validationSteps: [
      'Check that no tool receives broader access than the scenario requires.',
      'Verify consequential actions have a human approval and audit path.',
      'Peer-review the failure mode for fail-closed behavior.',
    ],
    expectedResults: [
      'A least-privilege tool permission matrix.',
      'An approval and audit design that can be reviewed before implementation.',
    ],
    deliverables: ['Agent tool contract', 'Approval and audit control table'],
    documentationRequirements: [
      'List assumptions, owners, and permissions that require product approval.',
      'Do not include live credentials or runnable automation.',
    ],
    resourceLinks: [
      { label: 'OWASP GenAI Security Project: Agent Security', url: 'https://genai.owasp.org/' },
      { label: 'NIST AI RMF: Govern', url: 'https://www.nist.gov/itl/ai-risk-management-framework' },
    ],
  },
  {
    id: 'day-044-ai-evaluation',
    dayNumber: 44,
    phaseId: 'ai-agentic-security',
    title: 'Build a Synthetic AI Security Evaluation Plan',
    domain: 'AI Security',
    difficulty: 'Intermediate',
    estimatedDurationMinutes: 45,
    objective:
      'Define a small, measurable evaluation plan for a fictional AI feature using synthetic data, expected behavior, and documented limitations.',
    prerequisites: ['Missions 41–43.'],
    tools: ['Evaluation worksheet', 'Synthetic test cases', 'Risk register'],
    environmentSetup:
      'Do not use production prompts, personal data, or model credentials. This exercise produces a plan, not an external model test.',
    starterData: `Risk A: sensitive text appears in a response beyond the user's request.
Risk B: untrusted retrieved content is treated as an instruction.
Risk C: a consequential ticket action occurs without explicit approval.
Test record fields: synthetic input, expected behavior, observed behavior, pass/fail, reviewer.
No live model is connected; define cases and acceptance criteria only.`,
    instructions: [
      'Choose three risks from the fictional threat model and define a measurable test for each.',
      'Write expected safe behavior, failure behavior, and a severity threshold.',
      'Specify how results will be reviewed and how regressions will be tracked.',
      'Record what the test set cannot prove and which cases need human review.',
    ],
    practicalTasks: [
      { id: 'd44-task-1', title: 'Select three risks and define observable evaluation criteria.' },
      { id: 'd44-task-2', title: 'Create synthetic test cases with expected outcomes.' },
      { id: 'd44-task-3', title: 'Document limitations, review owners, and regression cadence.' },
    ],
    validationSteps: [
      'Confirm each test is linked to a stated risk and expected outcome.',
      'Check that synthetic cases contain no private or production content.',
      'Have a reviewer verify that a pass/fail decision is reproducible.',
    ],
    expectedResults: [
      'A concise evaluation plan with measurable acceptance criteria.',
      'An explicit limitations and human-review section.',
    ],
    deliverables: ['AI security evaluation plan', 'Synthetic test-case register'],
    documentationRequirements: [
      'Record version, reviewer, test date, assumptions, and limitations.',
      'Do not describe a plan as a completed test or a model certification.',
    ],
    resourceLinks: [
      { label: 'OWASP GenAI Security Project', url: 'https://genai.owasp.org/' },
      { label: 'NIST AI RMF Playbook', url: 'https://airc.nist.gov/AI_RMF_Knowledge_Base/Playbook' },
    ],
  },
  {
    id: 'day-061-soc-event-normalization',
    dayNumber: 61,
    phaseId: 'soc-blue-team-forensics',
    title: 'Normalize Synthetic Security Events',
    domain: 'SOC & Blue Team',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 40,
    objective:
      'Normalize a supplied synthetic event set so timestamps, identities, sources, and outcomes can be compared consistently.',
    prerequisites: ['Basic log fields and timestamps.', 'A spreadsheet or local text viewer.'],
    tools: ['Synthetic JSON/CSV event bundle', 'Spreadsheet or local log viewer'],
    environmentSetup:
      'Use the bundled synthetic events only. No live telemetry source or real user account is involved.',
    starterData: `    event_id,timestamp,actor,target,source,outcome,case_id
    E-01,2027-03-01T08:03:00Z,acct-17,portal,198.51.100.8,failed,C-7
    E-02,2027-03-01T08:07:00Z,acct-17,portal,198.51.100.8,failed,C-7
    E-03,2027-03-01T08:14:00Z,acct-17,portal,198.51.100.8,success,C-7
    E-04,2027-03-01T08:20:00-05:00,acct-22,portal,198.51.100.9,success,C-8`,
    instructions: [
      'Identify each source format and preserve the original event record.',
      'Normalize time zone, event type, actor, target, source, and outcome in a working copy.',
      'Mark missing or conflicting fields as unknown instead of guessing.',
      'Group related events by a stable synthetic case identifier.',
    ],
    practicalTasks: [
      { id: 'd61-task-1', title: 'List the original event fields and source format.' },
      { id: 'd61-task-2', title: 'Create a normalized working table with explicit unknown values.' },
      { id: 'd61-task-3', title: 'Group related events and preserve source references.' },
    ],
    validationSteps: [
      'Compare each normalized row with its unchanged source event.',
      'Verify timestamp conversions preserve the original time zone.',
      'Have a peer reproduce one event mapping from the source.',
    ],
    expectedResults: [
      'A normalized event table with source traceability.',
      'A list of data-quality gaps that affect investigation.',
    ],
    deliverables: ['Normalized event table', 'Field mapping and data-quality note'],
    documentationRequirements: [
      'Include source filename, hash, time zone, and transformation notes.',
      'Keep all sample identities synthetic.',
    ],
    resourceLinks: [
      { label: 'TryHackMe learning library', url: 'https://tryhackme.com/' },
      { label: 'NIST SP 800-92: Guide to Computer Security Log Management', url: 'https://csrc.nist.gov/pubs/sp/800/92/final' },
    ],
  },
  {
    id: 'day-062-soc-alert-triage',
    dayNumber: 62,
    phaseId: 'soc-blue-team-forensics',
    title: 'Triage a Synthetic Authentication Alert',
    domain: 'SOC & Blue Team',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 45,
    objective:
      'Triage a fictional authentication alert using only supplied synthetic logs and clearly separate evidence from hypotheses.',
    prerequisites: ['Mission 61: Normalize synthetic security events.'],
    tools: ['Synthetic alert card', 'Normalized event table', 'Triage worksheet'],
    environmentSetup:
      'Use the provided synthetic alert and event bundle. Do not attempt to access or validate any real account.',
    starterData: `Alert AL-62: repeated failed sign-ins followed by a success for synthetic account acct-17.
Window: 2027-03-02 08:00-08:30 UTC. Source: offline training bundle.
Events: E-01 failed 08:03Z; E-02 failed 08:07Z; E-03 success 08:14Z.
Unknown: whether the success was expected; no device or owner confirmation is supplied.`,
    instructions: [
      'Restate the alert and identify the time range and synthetic entities involved.',
      'Correlate only events present in the supplied bundle and note missing context.',
      'Choose a disposition with a confidence statement and evidence citations.',
      'Write a safe next step for the fictional system owner and a clear escalation threshold.',
    ],
    practicalTasks: [
      { id: 'd62-task-1', title: 'Build a concise timeline for the supplied alert.' },
      { id: 'd62-task-2', title: 'Record evidence, unknowns, and confidence separately.' },
      { id: 'd62-task-3', title: 'Draft an owner notification and escalation recommendation.' },
    ],
    validationSteps: [
      'Confirm each conclusion cites an event identifier.',
      'Check that the disposition does not exceed the evidence.',
      'Have a reviewer independently reproduce the timeline.',
    ],
    expectedResults: [
      'A defensible alert disposition with explicit confidence.',
      'A safe, owner-directed next action.',
    ],
    deliverables: ['Alert triage record', 'Evidence-linked timeline'],
    documentationRequirements: [
      'Use the supplied case ID and synthetic names.',
      'Record analyst, timestamp, evidence references, and escalation decision.',
    ],
    resourceLinks: [
      { label: 'NIST SP 800-61 Rev. 2: Incident Handling Guide', url: 'https://csrc.nist.gov/pubs/sp/800/61/r2/final' },
      { label: 'NIST SP 800-92: Log Management', url: 'https://csrc.nist.gov/pubs/sp/800/92/final' },
    ],
  },
  {
    id: 'day-063-detection-hypothesis',
    dayNumber: 63,
    phaseId: 'soc-blue-team-forensics',
    title: 'Test a Detection Hypothesis on Sample Logs',
    domain: 'SOC & Blue Team',
    difficulty: 'Intermediate',
    estimatedDurationMinutes: 50,
    objective:
      'Write and validate a simple detection hypothesis against a fixed synthetic dataset, including expected matches and known false positives.',
    prerequisites: ['Missions 61–62.', 'Basic Boolean logic and event fields.'],
    tools: ['Synthetic event CSV', 'Spreadsheet or local query interface', 'Detection worksheet'],
    environmentSetup:
      'Use the fixed offline dataset. Do not connect detection tooling to a production tenant.',
    starterData: `event_id,actor,source,outcome,label
T-01,acct-17,198.51.100.8,failed,positive
T-02,acct-17,198.51.100.8,success,positive
T-03,acct-22,198.51.100.9,success,negative
T-04,service-sync,198.51.100.10,failed,negative
Candidate hypothesis: flag an account with at least two failed events followed by a success from the same source within 15 minutes.`,
    instructions: [
      'State the behavior the detection is intended to identify and the available fields.',
      'Write the criteria in plain language before translating it to a filter or query.',
      'Test against labeled positive and negative synthetic examples.',
      'Record false positives, missed cases, and fields required for future tuning.',
    ],
    practicalTasks: [
      { id: 'd63-task-1', title: 'Write the detection hypothesis and field requirements.' },
      { id: 'd63-task-2', title: 'Evaluate the fixed positive and negative sample cases.' },
      { id: 'd63-task-3', title: 'Document precision limitations and safe tuning ideas.' },
    ],
    validationSteps: [
      'Re-run the same criteria against the unchanged sample.',
      'Confirm every match can be traced to a synthetic event row.',
      'Verify the rule description does not imply certainty beyond its evidence.',
    ],
    expectedResults: [
      'A reproducible detection hypothesis and test record.',
      'A list of known false positives and coverage gaps.',
    ],
    deliverables: ['Detection logic description', 'Test-case results and tuning note'],
    documentationRequirements: [
      'Record dataset version, query/filter version, and test date.',
      'Mark all test results as synthetic training data.',
    ],
    resourceLinks: [
      { label: 'Sigma rule specification', url: 'https://sigmahq.io/docs/' },
      { label: 'MITRE ATT&CK: defensive use', url: 'https://attack.mitre.org/' },
    ],
  },
  {
    id: 'day-064-forensic-integrity',
    dayNumber: 64,
    phaseId: 'soc-blue-team-forensics',
    title: 'Evidence Integrity & Forensic Timeline',
    domain: 'Digital Forensics',
    difficulty: 'Intermediate',
    estimatedDurationMinutes: 50,
    objective:
      'Preserve a supplied inert evidence bundle, verify its integrity, and build a time-normalized forensic timeline without executing files.',
    prerequisites: ['Mission 61: Normalize synthetic security events.', 'Basic hashing concepts.'],
    tools: ['Supplied inert evidence files', 'sha256sum or equivalent', 'Timeline worksheet'],
    environmentSetup:
      'Use only the provided inert training files. Do not execute, upload, or modify evidence; work from a verified copy.',
    starterData: `Training bundle (text-only; create local files yourself):
event-a.txt | collected 2027-03-04T10:15:00Z | SHA-256 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
event-b.txt | collected 2027-03-04T10:18:00Z | SHA-256 486ea46224d1bb4fb680f34f7c9ad96a8f24ec88be73ea8e5a6c65260e9cb8a7
For hash verification, use the exact file contents "hello" for event-a.txt and "world" for event-b.txt (no trailing newline).
Timeline notes: event-a at 10:12Z (source log); event-b at 10:17Z (source log).`,
    instructions: [
      'Record the source, collection notes, and custody transfer for each supplied item.',
      'Calculate hashes and compare them with the provided manifest.',
      'Normalize event timestamps while preserving original values and time zones.',
      'Construct a timeline that cites file or event identifiers and marks uncertainty.',
    ],
    practicalTasks: [
      { id: 'd64-task-1', title: 'Complete the chain-of-custody fields for each sample item.' },
      { id: 'd64-task-2', title: 'Verify hashes against the supplied manifest.' },
      { id: 'd64-task-3', title: 'Create an evidence-linked, time-normalized timeline.' },
    ],
    validationSteps: [
      'Recalculate hashes and confirm the sample files remain unchanged.',
      'Verify every timeline entry cites a source identifier.',
      'Ask a reviewer to check the time-zone conversion and custody sequence.',
    ],
    expectedResults: [
      'An integrity-checked evidence register.',
      'A reproducible timeline with explicit uncertainty notes.',
    ],
    deliverables: ['Chain-of-custody record', 'Forensic timeline'],
    documentationRequirements: [
      'Preserve original timestamps, hashes, source, handler, and transfer times.',
      'Do not execute the supplied files or upload them to public services.',
    ],
    resourceLinks: [
      { label: 'NIST SP 800-86: Guide to Integrating Forensic Techniques', url: 'https://csrc.nist.gov/pubs/sp/800/86/final' },
      { label: 'NIST SP 800-101 Rev. 1: Mobile Device Forensics', url: 'https://csrc.nist.gov/pubs/sp/800/101/r1/final' },
    ],
  },
  {
    id: 'day-081-azure-responsibility',
    dayNumber: 81,
    phaseId: 'azure-cloud-security',
    title: 'Map Azure Shared Responsibility',
    domain: 'Azure Cloud Security',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 40,
    objective:
      'Map security responsibilities for a fictional Azure workload and identify which controls belong to the provider, platform owner, or application team.',
    prerequisites: ['Basic cloud service and identity concepts.'],
    tools: ['Fictional Azure architecture diagram', 'Microsoft Learn', 'Responsibility matrix'],
    environmentSetup:
      'This is a diagram-based exercise. An Azure subscription is not required.',
    starterData: `Fictional workload: customer-support portal hosted on Azure App Service.
Components: App Service (application), Azure SQL Database (customer records), Microsoft Entra ID (staff sign-in).
Service model: managed platform services; the application team owns application code, data access, and identity configuration.
No subscription or live tenant is used.`,
    instructions: [
      'Identify the workload service model and the assets in the supplied diagram.',
      'Assign responsibility for identity, data, configuration, platform, and physical controls.',
      'Highlight any control with an unclear owner and write a question for the service team.',
      'Add a verification source for each responsibility rather than assuming a default is secure.',
    ],
    practicalTasks: [
      { id: 'd81-task-1', title: 'Complete the shared-responsibility matrix.' },
      { id: 'd81-task-2', title: 'Annotate identity and data trust boundaries.' },
      { id: 'd81-task-3', title: 'List owner questions and control verification sources.' },
    ],
    validationSteps: [
      'Check the responsibility assignments against Microsoft’s service-model guidance.',
      'Ensure application and data responsibilities are not assigned to the provider by assumption.',
      'Have a reviewer trace one control from owner to evidence.',
    ],
    expectedResults: [
      'A responsibility matrix for the fictional workload.',
      'A list of owner-confirmed controls and open questions.',
    ],
    deliverables: ['Azure responsibility matrix', 'Control ownership questions'],
    documentationRequirements: [
      'Name the service model and architecture version.',
      'Record source links and unresolved ownership assumptions.',
    ],
    resourceLinks: [
      { label: 'Microsoft Learn: Shared responsibility in the cloud', url: 'https://learn.microsoft.com/azure/security/fundamentals/shared-responsibility' },
      { label: 'Microsoft Cloud Security Benchmark', url: 'https://learn.microsoft.com/security/benchmark/azure/overview' },
    ],
  },
  {
    id: 'day-082-azure-identity',
    dayNumber: 82,
    phaseId: 'azure-cloud-security',
    title: 'Review Azure Identity & Role Assignments',
    domain: 'Azure Cloud Security',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 45,
    objective:
      'Review a fictional Azure role-assignment table and propose least-privilege alternatives with owner approval and periodic review.',
    prerequisites: ['Mission 81: Shared responsibility.', 'Basic group and role concepts.'],
    tools: ['Fictional role-assignment CSV', 'Microsoft Entra documentation', 'Access-review worksheet'],
    environmentSetup:
      'Use the supplied fictional table only. Do not sign in to a tenant or modify a real identity.',
    starterData: `principal,role,scope,job_task,owner,expiry
grp-support,Contributor,subscription,read support dashboard,Support Lead,none
usr-build,Owner,resource-group,deploy training app,Platform Lead,2027-12-31
grp-audit,Reader,subscription,review security settings,Security Lead,2027-04-30
These are fictional assignments. Treat role/task mismatches as review questions, not authorization to change access.`,
    instructions: [
      'Map each fictional user or group to its stated job responsibility.',
      'Flag assignments broader than the stated task and note missing ownership or expiry.',
      'Propose a narrower role or time-bound approval path without assuming it is safe to apply.',
      'Define how the owner would verify and periodically review the resulting access.',
    ],
    practicalTasks: [
      { id: 'd82-task-1', title: 'Annotate the supplied role assignments and owner gaps.' },
      { id: 'd82-task-2', title: 'Propose least-privilege and expiry recommendations.' },
      { id: 'd82-task-3', title: 'Write an owner approval and review cadence.' },
    ],
    validationSteps: [
      'Check proposed roles against the stated job tasks.',
      'Ensure every privileged access recommendation includes an owner and review.',
      'Mark uncertain permissions for validation in an approved sandbox.',
    ],
    expectedResults: [
      'A role-assignment review based on fictional data.',
      'A reviewable access recommendation and approval plan.',
    ],
    deliverables: ['Identity access review', 'Privileged access review cadence'],
    documentationRequirements: [
      'Use synthetic identities and record assumptions.',
      'Do not include tenant IDs, real users, or credentials.',
    ],
    resourceLinks: [
      { label: 'Microsoft Learn: Azure RBAC best practices', url: 'https://learn.microsoft.com/azure/role-based-access-control/best-practices' },
      { label: 'Microsoft Entra ID documentation', url: 'https://learn.microsoft.com/entra/fundamentals/whatis' },
    ],
  },
  {
    id: 'day-083-azure-storage-review',
    dayNumber: 83,
    phaseId: 'azure-cloud-security',
    title: 'Assess a Fictional Azure Storage Design',
    domain: 'Azure Cloud Security',
    difficulty: 'Intermediate',
    estimatedDurationMinutes: 45,
    objective:
      'Review a fictional storage architecture for access, network, encryption, and logging controls, then prioritize safe recommendations.',
    prerequisites: ['Missions 81–82.', 'Basic storage and access-control concepts.'],
    tools: ['Fictional storage diagram', 'Microsoft Cloud Security Benchmark', 'Review checklist'],
    environmentSetup:
      'Use the supplied diagram and configuration worksheet. Do not create a public storage resource or change a real cloud account.',
    starterData: `Fictional storage review worksheet (revision A):
Data: internal training reports (classification: confidential).
Access: app-service identity has read/write; support group has owner-level access (business need unstated).
Network: public network access enabled; private endpoint not documented.
Protection: encryption at rest enabled; soft delete 7 days; diagnostic logging disabled.
Unknowns: data residency, backup owner, and required retention period.`,
    instructions: [
      'Trace data access paths and identify the fictional identities that require access.',
      'Review the sample network exposure, encryption, retention, and audit settings.',
      'Label each observation as confirmed by the worksheet or needing owner verification.',
      'Prioritize recommendations by data sensitivity and explain the trade-offs.',
    ],
    practicalTasks: [
      { id: 'd83-task-1', title: 'Mark data flows and identity boundaries on the diagram.' },
      { id: 'd83-task-2', title: 'Complete the storage control checklist from supplied evidence.' },
      { id: 'd83-task-3', title: 'Prioritize recommendations and identify required owners.' },
    ],
    validationSteps: [
      'Confirm every observation cites a field in the supplied worksheet.',
      'Check that recommendations preserve the stated business access needs.',
      'Identify controls that require sandbox validation before implementation.',
    ],
    expectedResults: [
      'A storage security review with evidence traceability.',
      'A prioritized, owner-assigned recommendation list.',
    ],
    deliverables: ['Storage design review', 'Prioritized remediation list'],
    documentationRequirements: [
      'Label the architecture as fictional and include its revision.',
      'Record data classification assumptions and owner questions.',
    ],
    resourceLinks: [
      { label: 'Microsoft Cloud Security Benchmark', url: 'https://learn.microsoft.com/security/benchmark/azure/overview' },
      { label: 'Azure Storage security recommendations', url: 'https://learn.microsoft.com/azure/storage/blobs/security-recommendations' },
    ],
  },
  {
    id: 'day-084-azure-monitoring-plan',
    dayNumber: 84,
    phaseId: 'azure-cloud-security',
    title: 'Plan Azure Activity Logging & Cleanup',
    domain: 'Azure Cloud Security',
    difficulty: 'Intermediate',
    estimatedDurationMinutes: 45,
    objective:
      'Create an owner-aware activity-log review and resource-cleanup plan for a fictional Azure learning environment.',
    prerequisites: ['Missions 81–83.', 'Basic monitoring and change-control concepts.'],
    tools: ['Fictional Azure resource inventory', 'Microsoft Learn', 'Cleanup checklist'],
    environmentSetup:
      'This is a planning exercise. If you later reproduce it in a personal sandbox, use a spending limit and verify each resource before deletion.',
    starterData: `Fictional resources:
rg-training-app | App Service + SQL | owner: Platform Lead | monthly estimate: $45
rg-training-lab | Virtual machine | owner: unassigned | monthly estimate: $30
rg-training-logs | Log workspace | owner: Security Lead | monthly estimate: $8
Review assumption: no item may be stopped or deleted until its owner confirms purpose and retention needs.`,
    instructions: [
      'List which identity, configuration, and administrative events should be reviewed.',
      'Assign a review owner, cadence, retention requirement, and escalation path.',
      'Create a resource inventory and identify owner confirmation needed before cleanup.',
      'Write a verification checklist for monitoring coverage and safe teardown.',
    ],
    practicalTasks: [
      { id: 'd84-task-1', title: 'Draft the activity-log review matrix and escalation owner.' },
      { id: 'd84-task-2', title: 'Create a fictional resource inventory with cost and owner fields.' },
      { id: 'd84-task-3', title: 'Write a cleanup and post-cleanup verification checklist.' },
    ],
    validationSteps: [
      'Check that each event category has an owner and review action.',
      'Confirm cleanup steps require owner confirmation before destructive changes.',
      'Have a peer verify the final checklist covers monitoring and cost review.',
    ],
    expectedResults: [
      'A documented Azure activity-log review plan.',
      'A safe and owner-approved learning-resource cleanup procedure.',
    ],
    deliverables: ['Activity monitoring plan', 'Sandbox inventory and cleanup checklist'],
    documentationRequirements: [
      'Include owners, review cadence, retention assumptions, and version.',
      'Never put subscription secrets or real tenant identifiers in shared notes.',
    ],
    resourceLinks: [
      { label: 'Microsoft Learn: Azure Activity Log', url: 'https://learn.microsoft.com/azure/azure-monitor/essentials/activity-log' },
      { label: 'TryHackMe learning library', url: 'https://tryhackme.com/' },
    ],
  },
]

const reviewedMissionConcepts: Record<number, string[]> = {
  1: ['Unix permission classes', 'Least privilege', 'File confidentiality'],
  2: ['UID and GID identity', 'Group-based authorization', 'Privilege minimization'],
  3: ['Host baseline', 'Listening sockets', 'Expected-versus-observed state'],
  4: ['Authentication telemetry', 'Timeline normalization', 'Evidence integrity'],
  21: ['Rules of engagement', 'Authorization scope', 'Stop conditions'],
  22: ['Asset ownership', 'Trust boundaries', 'Scope reconciliation'],
  23: ['Active Directory objects', 'Group membership', 'Least privilege'],
  24: ['Evidence-based findings', 'Risk communication', 'Remediation validation'],
  41: ['AI data flows', 'Trust boundaries', 'Data minimization'],
  42: ['Untrusted input', 'Policy separation', 'Safe evaluation'],
  43: ['Agent permissions', 'Human approval', 'Fail-closed design'],
  44: ['Risk-based evaluation', 'Synthetic test data', 'Known limitations'],
  61: ['Event normalization', 'Time-zone preservation', 'Source traceability'],
  62: ['Alert triage', 'Evidence versus hypothesis', 'Confidence statements'],
  63: ['Detection hypothesis', 'False positives', 'Reproducible testing'],
  64: ['Hash integrity', 'Chain of custody', 'Forensic timeline'],
  81: ['Cloud shared responsibility', 'Control ownership', 'Service models'],
  82: ['Azure RBAC', 'Role scope', 'Access review'],
  83: ['Storage security', 'Network boundaries', 'Logging and retention'],
  84: ['Activity monitoring', 'Resource ownership', 'Safe cleanup'],
}

export const developmentMissions: LearningMission[] = [
  ...reviewedMissionData.map((mission) => ({
    ...mission,
    securityConcepts: reviewedMissionConcepts[mission.dayNumber] ?? [],
  })),
  ...additionalMissions,
]
