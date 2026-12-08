import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MissionStatusBadge } from '@/features/learning/components/MissionStatusBadge'
import { ProgressBar } from '@/features/learning/components/ProgressBar'
import type { MissionStatus } from '@/features/learning/types'

describe('learning progress components', () => {
  it('clamps progress indicators to the accessible 0–100 range', () => {
    const { rerender } = render(
      <ProgressBar label="Mission progress" value={120} />,
    )
    const progress = screen.getByRole('progressbar', {
      name: 'Mission progress',
    })

    expect(progress).toHaveAttribute('aria-valuenow', '100')

    rerender(<ProgressBar label="Mission progress" value={-5} />)
    expect(progress).toHaveAttribute('aria-valuenow', '0')
  })

  it('renders a visible fallback for an invalid mission status', () => {
    render(<MissionStatusBadge status={'unknown' as MissionStatus} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Unknown status')
  })
})
