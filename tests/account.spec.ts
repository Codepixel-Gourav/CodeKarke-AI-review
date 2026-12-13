import { expect, test } from '@playwright/test'

test('sign in, save a lesson, reload and return to isolated guest progress', async ({ page, baseURL }) => {
  test.skip(!baseURL?.includes(':4176'), 'Requires the account test configuration')
  const user = { id: 'test-student', email: 'student@example.org' }
  let saved: { payload: string, learner: string } | undefined
  await page.route('https://student.test/**', async route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/auth/v1/token') return route.fulfill({ json: {
      user, access_token: 'test-token', refresh_token: 'test-refresh', expires_in: 3600, token_type: 'bearer',
    } })
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204 })
    if (path === '/auth/v1/user') {
      if (request.method() === 'PUT') Object.assign(user, { user_metadata: request.postDataJSON().data })
      return route.fulfill({ json: user })
    }
    if (path === '/rest/v1/learning_progress') {
      if (request.method() === 'GET') return route.fulfill({ json: saved ? [saved] : [] })
      saved = { ...saved, ...request.postDataJSON() }
      return route.fulfill({ json: saved })
    }
    return route.abort()
  })
  await page.goto('./#/learning')
  await page.getByLabel('Email', { exact: true }).fill(user.email)
  await page.getByLabel('Password', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText(user.email)).toBeVisible()
  await page.getByText('Set up your student profile').click()
  await page.getByLabel('Display name').fill('Asha')
  await page.getByLabel('Learning goal').fill('Build a Java API')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Asha · Edit profile')).toBeVisible()
  await page.goto('./#/core-java/introduction')
  await page.getByRole('button', { name: 'Mark as Completed' }).click()
  await expect.poll(() => JSON.parse(saved?.payload ?? '{}').completed).toEqual(['introduction'])
  expect(saved?.learner).toBe(user.id)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Completed', exact: true })).toBeVisible()
  await page.goto('./#/learning')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByText('0 of 48', { exact: true })).toBeVisible()
})
