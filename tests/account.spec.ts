import { expect, test } from '@playwright/test'

test('student profile and progress survive a new browser session', async ({ page, browser, baseURL }) => {
  test.skip(!baseURL?.includes(':4175'), 'Requires packaged Spring Boot')
  const username = 'student_' + Date.now()
  const password = 'study-example-' + Date.now()
  await page.goto('./#/learning')
  await page.getByText('New here? Create account').click()
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByText('@' + username)).toBeVisible()
  await expect(page.getByText("Leaderboard · Top 10")).toBeVisible()
  await page.getByText('Edit student profile').click()
  await page.getByLabel('Display name').fill('Asha')
  await page.getByLabel('Learning goal').fill('Build a Java API')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Profile saved.')).toBeVisible()
  await page.goto('./#/core-java/introduction')
  await page.getByRole('button', { name: 'Mark as Completed' }).click()
  await page.goto('./#/learning')
  await page.getByText("Edit student profile").click()
  await expect(page.getByLabel("Display name")).toHaveValue("Asha")
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByText('0 of 72', { exact: true })).toBeVisible()
  const other = await browser.newPage({ baseURL })
  try {
    await other.goto('./#/learning')
    await other.getByLabel('Username').fill(username)
    await other.getByLabel('Password', { exact: true }).fill(password)
    await other.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(other.getByText('1 of 72', { exact: true })).toBeVisible()
    await other.getByText('Edit student profile').click()
    await expect(other.getByLabel('Display name')).toHaveValue('Asha')
    await expect(other.getByLabel('Learning goal')).toHaveValue('Build a Java API')
  } finally {
    await other.close()
  }
})

test('accounts reject incorrect credentials, cross-account edits and stale writes', async ({ request, baseURL }) => {
  test.skip(!baseURL?.includes(':4175'), 'Requires packaged Spring Boot')
  const data = { username: 'learner_' + Date.now(), password: 'long-test-password' }
  const guest = { 'X-Student': 'guest' }
  const path = '/api/account'
  const student = await request.post(path + '/signup', { data, headers: guest })
  expect(student.ok()).toBeTruthy()
  const headers = { 'X-Student': (await student.json()).profile.id }
  const row = { slot: 'codekarke.sql.project.v1', payload: '["schema"]', revision: '2e24436a-d01f-4d7c-909a-458c770f9858' }
  const save = () => request.post(path + '/progress', { data: row, headers })
  expect((await save()).ok()).toBeTruthy()
  expect((await save()).status()).toBe(409)
  expect((await request.post(path + '/logout', { headers })).ok()).toBeTruthy()
  expect((await save()).status()).toBe(401)
  expect((await request.post(path + '/login', { headers: guest, data: { ...data, password: 'incorrect-password' } })).status()).toBe(401)
  const second = await request.post(path + '/signup', { headers: guest, data: { ...data, username: data.username + '_b' } })
  expect((await second.json()).rows).toEqual([])
  expect((await save()).status()).toBe(401)
})

test('password recovery is single-use and expires existing sessions', async ({ request, baseURL }) => {
  test.skip(!baseURL?.includes(':4175'), 'Requires packaged Spring Boot')
  const path = '/api/account'
  const guest = { 'X-Student': 'guest' }
  const username = 'reset_' + Date.now()
  const password = 'original-pass-123'
  const result = await request.post(path + '/signup', { headers: guest, data: { username, password } })
  const headers = { 'X-Student': (await result.json()).profile.id }
  const issued = await request.post(path + '/recovery-code', { headers, data: { password } })
  const { code } = await issued.json()
  const data = { username, code, password: 'updated-pass-456' }
  const reset = () => request.post(path + '/reset', { headers: guest, data })
  expect((await reset()).ok()).toBeTruthy()
  expect(await (await request.get(path)).json()).toEqual({})
  expect((await reset()).status()).toBe(401)
  expect((await request.post(path + '/login', { headers: guest, data: { username, password: data.password } })).ok()).toBeTruthy()
})

test('leaderboard requires consent and students cannot grant tutor access', async ({ request, baseURL }) => {
  test.skip(!baseURL?.includes(':4175'), 'Requires packaged Spring Boot')
  const username = 'board_' + Date.now()
  const student = await request.post('/api/account/signup', { headers: { 'X-Student': 'guest' }, data: { username, password: 'private-test-password' } })
  const { profile } = await student.json()
  const headers = { 'X-Student': profile.id }
  const action = (name: string, enabled: boolean) => request.post('/api/account/community/' + name, { headers, data: { id: profile.id, enabled } })
  expect((await action('tutor', true)).status()).toBe(403)
  const saved = await request.post('/api/account/progress', { headers, data: {
    slot: 'codekarke.sql.progress.v1', payload: '{"completed":["select","joins","joins","missing-id"]}', revision: '2e24436a-d01f-4d7c-909a-458c770f9858'
  } })
  expect(saved.ok()).toBeTruthy()
  expect((await (await action('view', false)).json()).ranked).toBe(false)
  expect((await (await action('rank', true)).json()).leaders).toContainEqual({ username, lessons: 2 })
  expect((await (await action('rank', false)).json()).leaders).not.toContainEqual({ username, lessons: 2 })
})

test('retry handles a lost save response and preserves newer edits', async ({ page, baseURL }) => {
  test.skip(!baseURL?.includes(':4175'), 'Requires packaged Spring Boot')
  await page.goto('./#/learning')
  await page.getByText('New here? Create account').click()
  await page.getByLabel('Username').fill('retry_' + Date.now())
  await page.getByLabel('Password', { exact: true }).fill('retry-test-password')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
  let dropped = false
  await page.route('**/api/account/progress', async route => {
    if (dropped || route.request().postDataJSON().slot !== 'codekarke.sql.project.v1') return route.continue()
    dropped = true
    const response = await route.fetch()
    expect(response.ok()).toBeTruthy()
    await route.abort()
  })
  await page.goto('./#/sql/project')
  const milestones = page.getByRole('checkbox')
  await milestones.first().check()
  const retry = page.getByRole('button', { name: 'Retry save' })
  await expect(retry).toBeVisible()
  await milestones.nth(1).check()
  await retry.click()
  await expect(retry).toHaveCount(0)
  await expect(page.getByText('Saving progress…')).toHaveCount(0)
  await page.reload()
  await expect(milestones.first()).toBeChecked()
  await expect(milestones.nth(1)).toBeChecked()
})
