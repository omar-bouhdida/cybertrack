import { expect, test } from '@playwright/test'

const password = 'Cybertrack123!'

test('rejects invalid credentials and a duplicate registration', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

  await page.getByLabel('Email').fill(`invalid-${Date.now()}@example.invalid`)
  await page.getByLabel('Password', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toContainText(/invalid|credentials|failed/i)

  await page.getByRole('link', { name: 'Create an account' }).click()
  const email = `duplicate-${Date.now()}@example.invalid`
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

  await page.getByRole('link', { name: 'Create an account' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('alert')).toContainText(/already|registered|exists/i)
})

test('logs in, restores the session on refresh, and blocks protected routes after logout', async ({ page }) => {
  const email = `login-${Date.now()}@example.invalid`

  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

  await page.goto('/roadmap')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

test('loads and updates the trigger-created profile', async ({ page }) => {
  const email = `profile-${Date.now()}@example.invalid`
  const username = `ct_${Date.now().toString().slice(-10)}`

  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Full name').fill('Cybertrack Test')
  await page.getByLabel('Avatar URL').fill('https://example.com/avatar.png')
  const profilePatch = page.waitForResponse(
    (response) =>
      response.url().includes('/rest/v1/profiles') &&
      response.request().method() === 'PATCH',
  )
  await page.getByRole('button', { name: 'Save profile' }).click()
  expect((await profilePatch).status()).toBe(200)

  await page.reload()
  await expect(page.getByLabel('Username')).toHaveValue(username)
  await expect(page.getByLabel('Full name')).toHaveValue('Cybertrack Test')
})

test('submits a password reset request locally', async ({ page }) => {
  const email = `reset-${Date.now()}@example.invalid`

  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toContainText(
    'password reset link has been sent',
  )

  const mailResponse = await page.request.get(
    'http://127.0.0.1:54324/view/latest.html',
  )
  expect(mailResponse.ok()).toBe(true)
  const mailHtml = await mailResponse.text()
  const recoveryUrl = mailHtml
    .match(/href="([^"]*type=recovery[^"]*)"/)?.[1]
    ?.replaceAll('&amp;', '&')
  expect(recoveryUrl).toBeTruthy()

  await page.goto(recoveryUrl!)
  await expect(
    page.getByRole('heading', { name: 'Choose a new password' }),
  ).toBeVisible()
  await page
    .getByLabel('New password', { exact: true })
    .fill('Cybertrack456!')
  await page
    .getByLabel('Confirm new password')
    .fill('Cybertrack456!')
  await page.getByRole('button', { name: 'Update password' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('Cybertrack456!')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your command center' }),
  ).toBeVisible()
})
