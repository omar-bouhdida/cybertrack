import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { CommandCenterPage } from '@/features/command-center/CommandCenterPage'

describe('CommandCenterPage', () => {
  it('renders the zero-state dashboard and five learning phases', async () => {
    render(
      <MemoryRouter>
        <CommandCenterPage />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Your command center' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Learning phases' }))
      .toBeInTheDocument()

    const phaseProgress = screen.getAllByRole('progressbar')
    expect(phaseProgress).toHaveLength(5)
    expect(phaseProgress.every((bar) => bar.getAttribute('aria-valuenow') === '0'))
      .toBe(true)

    const todayMission = screen.getByText("Today's mission")
    expect(todayMission).toBeInTheDocument()
    expect(
      within(todayMission.closest('section') ?? document.body).getByText(
        'Linux Filesystem Permissions & Least Privilege',
      ),
    ).toBeInTheDocument()
  })
})
