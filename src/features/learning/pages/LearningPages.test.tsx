import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { developmentMissions } from '@/features/learning/data/developmentMissions'
import { MissionDetailPage } from '@/features/learning/pages/MissionDetailPage'
import { MissionsPage } from '@/features/learning/pages/MissionsPage'
import { RoadmapPage } from '@/features/learning/pages/RoadmapPage'
import { RoadmapPhasePage } from '@/features/learning/pages/RoadmapPhasePage'

function renderRoadmap() {
  return render(
    <MemoryRouter initialEntries={['/roadmap']}>
      <Routes>
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/roadmap/:phaseId" element={<RoadmapPhasePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function renderMissionList() {
  return render(
    <MemoryRouter initialEntries={['/missions']}>
      <MissionsPage />
    </MemoryRouter>,
  )
}

function renderMissionDetail(missionId: string) {
  return render(
    <MemoryRouter initialEntries={[`/missions/${missionId}`]}>
      <Routes>
        <Route path="/missions/:missionId" element={<MissionDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('learning pages', () => {
  it('shows five roadmap phases and opens the selected phase details', async () => {
    const user = userEvent.setup()
    renderRoadmap()

    expect(
      screen.getByRole('heading', { name: 'My Roadmap' }),
    ).toBeInTheDocument()
    const phaseLinks = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/roadmap/'))
    expect(phaseLinks).toHaveLength(5)

    await user.click(
      screen.getByRole('link', {
        name: /Linux Security & Cybersecurity Foundations/,
      }),
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Linux Security & Cybersecurity Foundations',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Learning objectives' }),
    ).toBeInTheDocument()
  })

  it('searches and filters the mission list by domain and difficulty', async () => {
    const user = userEvent.setup()
    renderMissionList()

    expect(await screen.findByText('Showing 100 of 100 missions'))
      .toBeInTheDocument()

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter by domain' }),
      'Linux Security',
    )
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter by difficulty' }),
      'Beginner',
    )
    await user.type(
      screen.getByRole('searchbox', { name: 'Search missions' }),
      'Linux Filesystem Permissions & Least Privilege',
    )

    expect(await screen.findByText('Showing 1 of 100 missions'))
      .toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'Linux Filesystem Permissions & Least Privilege',
      }),
    ).toBeInTheDocument()
  })

  it('updates checklist progress and completes a mission after all tasks', async () => {
    const user = userEvent.setup()
    const mission = developmentMissions.find(
      (candidate) => candidate.dayNumber === 9,
    )
    if (!mission) throw new Error('Expected day 9 mission in curriculum data')

    renderMissionDetail(mission.id)

    expect(
      await screen.findByRole('heading', { name: mission.title }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start mission' }))
    expect(screen.getAllByText('In Progress').length).toBeGreaterThan(0)

    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes).toHaveLength(mission.practicalTasks.length)
    for (const checkbox of checkboxes) await user.click(checkbox)

    expect(
      screen.getByRole('progressbar', { name: 'Practical task progress' }),
    ).toHaveAttribute('aria-valuenow', '100')
    await user.click(screen.getByRole('button', { name: 'Complete mission' }))

    expect(screen.getAllByText('Completed').length).toBeGreaterThan(0)
    expect(
      screen.queryByRole('button', { name: 'Complete mission' }),
    ).not.toBeInTheDocument()
  })

  it('shows a useful empty state for a missing mission', async () => {
    renderMissionDetail('missing-mission-id')

    expect(
      await screen.findByRole('heading', { name: 'Mission not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Back to authored missions/ }),
    ).toBeInTheDocument()
  })

  it('shows an empty state when mission filters match nothing', async () => {
    const user = userEvent.setup()
    renderMissionList()

    const search = await screen.findByRole('searchbox', {
      name: 'Search missions',
    })
    await user.type(search, 'no mission can match this search')

    const emptyState = await screen.findByRole('heading', {
      name: 'No missions match these filters',
    })
    expect(emptyState).toBeInTheDocument()
    expect(screen.getByText('Showing 0 of 100 missions')).toBeInTheDocument()
  })
})
