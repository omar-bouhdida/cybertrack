import { expect, test } from '@playwright/test'

test('completes a mission through the roadmap and verifies progress', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Sign in' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Create an account' }).click()
  await expect(
    page.getByRole('heading', { name: 'Register' }),
  ).toBeVisible()

  const email = `playwright-${Date.now()}@example.invalid`
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('Cybertrack123!')
  await page
    .getByLabel('Confirm password')
    .fill('Cybertrack123!')
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'My Roadmap' }).click()
  await expect(page.getByRole('heading', { name: 'My Roadmap' })).toBeVisible()

  await page.locator('a[href="/roadmap/linux-foundations"]').click()
  await expect(
    page.getByRole('heading', {
      name: 'Linux Security & Cybersecurity Foundations',
    }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'View phase missions' }).click()
  await expect(
    page.getByRole('heading', { name: 'Daily Missions' }),
  ).toBeVisible()

  await page.getByRole('combobox', { name: 'Filter by domain' }).selectOption(
    'Linux Security',
  )
  await page
    .getByRole('combobox', { name: 'Filter by difficulty' })
    .selectOption('Beginner')
  await page
    .getByRole('searchbox', { name: 'Search missions' })
    .fill('Linux Filesystem Permissions & Least Privilege')

  await expect(page.getByText('Showing 1 of 100 missions')).toBeVisible()
  await page.locator('a[href="/missions/day-001-linux-permissions"]').click()
  await expect(
    page.getByRole('heading', {
      name: 'Linux Filesystem Permissions & Least Privilege',
    }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Start mission' }).click()
  await expect(page.getByText('In Progress', { exact: true }).first())
    .toBeVisible()

  for (const task of [
    'Record the initial owner, group, and mode of the sample files.',
    'Apply the requested least-privilege mode to the practice file.',
    'Verify the resulting mode and document the reasoning.',
  ]) {
    await page.getByRole('checkbox', { name: task }).check()
  }

  await expect(
    page.getByRole('progressbar', { name: 'Practical task progress' }),
  ).toHaveAttribute('aria-valuenow', '100')
  await page.getByRole('button', { name: 'Complete mission' }).click()
  await expect(page.getByText('Completed', { exact: true })).toHaveCount(2)

  await page.getByRole('link', { name: 'Mission list' }).click()
  await expect(page.getByText('1 / 100 · 1%')).toBeVisible()
  await expect(
    page.getByRole('progressbar', {
      name: '100-day curriculum completion',
    }),
  ).toHaveAttribute('aria-valuenow', '1')
})
