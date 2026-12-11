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
    await expect(page.getByText('0 of 4 available lessons completed', { exact: false })).toBeVisible()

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
