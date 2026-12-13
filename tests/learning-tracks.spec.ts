import { expect, test } from '@playwright/test'

test('opens all tracks and keeps completion and quiz scores scoped to their course', async ({ page }) => {
  await page.goto('./#courses')

  for (const [title, id, chapter] of [
    ['SQL', 'sql', 'Select and Filter Rows'],
    ['Spring Boot', 'spring-boot', 'Create a Spring Boot App'],
    ['AI-Assisted Development', 'ai-assisted-development', 'Turn Requirements into a Prompt'],
  ]) {
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    await card.getByRole('link', { name: 'Start Course' }).click()
    await expect(page).toHaveURL(`./#/${id}`)
    await expect(page.getByRole('heading', { name: title, exact: true, level: 1 })).toBeVisible()
    await page.getByRole('link', { name: 'Continue Learning' }).click()
    await expect(page.getByRole('heading', { name: chapter, exact: true })).toBeVisible()
    await expect(page.getByText('0 of 6 available lessons completed', { exact: false })).toBeVisible()

    if (id === 'sql') {
      await page.getByRole('radio', { name: 'WHERE', exact: true }).check()
      await page.getByRole('button', { name: 'Submit Quiz' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Quiz score: 1/1' })).toBeVisible()
      await page.getByRole('button', { name: 'Mark as Completed' }).click()
      await page.reload()
      await expect(page.getByText('Saved score: 1/1')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Completed', exact: true })).toHaveAttribute('aria-pressed', 'true')
    } else {
      await expect(page.getByText(/Saved score/)).toHaveCount(0)
    }
    await page.getByRole('link', { name: 'All courses' }).click()
  }

  const sql = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'SQL', exact: true }) })
  await expect(sql.getByRole('link', { name: 'Continue Learning' })).toHaveAttribute('href', '#/sql/select')
  await expect(sql.getByRole('progressbar')).toHaveAttribute('value', '1')
  await expect(page.getByRole('progressbar', { name: 'Core Java progress' })).toHaveAttribute('value', '0')
})

test('opens each course project and tracks milestones independently of lesson progress', async ({ page }) => {
  await page.addInitScript(() => {
    const key = 'codekarke.sql.progress.v1'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      completed: ['select', 'joins', 'aggregates', 'transactions', 'windows', 'indexes'], last: 'transactions', scores: {},
    }))
  })
  await page.goto('./#/sql')
  await page.getByRole('link', { name: 'Go to course project' }).click()
  await expect(page).toHaveURL('./#/sql/project')
  await expect(page.getByRole('heading', { name: 'Build a support-ticket report' })).toBeVisible()
  const status = page.getByRole('status')
  await expect(status).toHaveText('0 of 4 milestones completed.')
  for (const milestone of await page.getByRole('checkbox').all()) await milestone.check()
  await expect(status).toHaveText('Course and project complete.')
  await page.reload()
  await expect(status).toHaveText('Course and project complete.')
  await page.getByRole('checkbox').first().uncheck()
  await expect(status).toHaveText('3 of 4 milestones completed.')

  for (const [id, name] of [
    ['core-java', 'Build a command-line expense tracker'],
    ['spring-boot', 'Build and test a task API'],
    ['ai-assisted-development', 'Deliver a reviewed AI-assisted change'],
  ]) {
    await page.goto(`./#/${id}/project`)
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('0 of 4 milestones completed.')
    await expect(page.getByRole('heading', { name: 'Verify your work' })).toBeVisible()
  }
})

test('opens a project extension without changing course completion', async ({ page }) => {
  await page.goto('./#/sql/project')
  await page.getByText('Show a hint', { exact: true }).click()
  await expect(page.getByText('WITH ranked AS', { exact: false })).toBeVisible()
  await page.getByText('Check your result', { exact: true }).click()
  await expect(page.getByText('Expect A → 2', { exact: false })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('0 of 4 milestones completed.')
})
