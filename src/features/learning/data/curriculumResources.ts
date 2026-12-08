import type { ResourceLink } from '@/features/learning/types'

export const curriculumResources = {
  linux: [
    {
      label: 'Ubuntu Server documentation',
      url: 'https://documentation.ubuntu.com/server/',
    },
    {
      label: 'Linux manual pages',
      url: 'https://man7.org/linux/man-pages/',
    },
  ],
  offensive: [
    {
      label: 'NIST SP 800-115: Information Security Testing',
      url: 'https://csrc.nist.gov/pubs/sp/800/115/final',
    },
    {
      label: 'MITRE ATT&CK knowledge base',
      url: 'https://attack.mitre.org/',
    },
  ],
  activeDirectory: [
    {
      label: 'Microsoft Learn: Active Directory Domain Services overview',
      url: 'https://learn.microsoft.com/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview',
    },
    {
      label: 'TryHackMe: Intro to Active Directory',
      url: 'https://tryhackme.com/room/introtoad',
    },
  ],
  ai: [
    {
      label: 'OWASP Top 10 for LLM Applications',
      url: 'https://owasp.org/www-project-top-10-for-large-language-model-applications/',
    },
    {
      label: 'NIST AI Risk Management Framework',
      url: 'https://www.nist.gov/itl/ai-risk-management-framework',
    },
  ],
  soc: [
    {
      label: 'NIST SP 800-92: Guide to Computer Security Log Management',
      url: 'https://csrc.nist.gov/pubs/sp/800/92/final',
    },
    {
      label: 'MITRE ATT&CK knowledge base',
      url: 'https://attack.mitre.org/',
    },
  ],
  forensics: [
    {
      label: 'NIST SP 800-86: Guide to Integrating Forensic Techniques',
      url: 'https://csrc.nist.gov/pubs/sp/800/86/final',
    },
    {
      label: 'NIST SP 800-61 Rev. 2: Incident Handling Guide',
      url: 'https://csrc.nist.gov/pubs/sp/800/61/r2/final',
    },
  ],
  azure: [
    {
      label: 'Microsoft Cloud Security Benchmark',
      url: 'https://learn.microsoft.com/security/benchmark/azure/overview',
    },
    {
      label: 'Microsoft Learn: Azure security documentation',
      url: 'https://learn.microsoft.com/azure/security/',
    },
  ],
  azureIdentity: [
    {
      label: 'Microsoft Learn: Azure RBAC best practices',
      url: 'https://learn.microsoft.com/azure/role-based-access-control/best-practices',
    },
    {
      label: 'Microsoft Entra ID documentation',
      url: 'https://learn.microsoft.com/entra/fundamentals/whatis',
    },
  ],
  azureStorage: [
    {
      label: 'Azure Storage security recommendations',
      url: 'https://learn.microsoft.com/azure/storage/blobs/security-recommendations',
    },
    {
      label: 'Microsoft Cloud Security Benchmark',
      url: 'https://learn.microsoft.com/security/benchmark/azure/overview',
    },
  ],
} satisfies Record<string, ResourceLink[]>
