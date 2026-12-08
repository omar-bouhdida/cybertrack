import { aprilMissions } from '@/features/learning/data/aprilMissions'
import { decemberMissions } from '@/features/learning/data/decemberMissions'
import { februaryMissions } from '@/features/learning/data/februaryMissions'
import { januaryMissions } from '@/features/learning/data/januaryMissions'
import { marchMissions } from '@/features/learning/data/marchMissions'

export const additionalMissions = [
  ...decemberMissions,
  ...januaryMissions,
  ...februaryMissions,
  ...marchMissions,
  ...aprilMissions,
]
