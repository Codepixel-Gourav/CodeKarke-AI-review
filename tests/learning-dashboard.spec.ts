import { expect, test } from '@playwright/test'

test('resumes lessons and projects from saved learning progress', async ({ page }) => {
  await page.addInitScript(() => {
    const set = (key: string, value: unknown) => localStorage.setItem(`codekarke.${key}.v1`, JSON.stringify(value))
    set('core-java.progress', { completed: ['introduction'], last: 'loops', scores: { introduction: 4, loops: 0 } })
    set('sql.progress', { completed: ['select', 'joins', 'aggregates', 'transactions', 'windows', 'indexes'], last: 'transactions', scores: {} })
    set('sql.project', ['schema'])
    set('spring-boot.progress', { completed: ['setup', 'rest', 'validation', 'testing', 'configuration', 'errors'], last: 'testing', scores: {} })
    set('spring-boot.project', ['create', 'read', 'errors', 'tests'])
  })
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('./')
  await page.getByRole('navigation', { name: 'Footer navigation' }).getByRole('link', { name: 'My learning' }).click()
  await expect(page).toHaveURL('./#/learning')
  await expect(page.getByRole('heading', { name: 'My learning', exact: true })).toBeFocused()
  await expect(page.getByText('13 of 72', { exact: true })).toBeVisible()
  await expect(page.getByText('1 of 10', { exact: true })).toBeVisible()

  const java = page.getByRole('article', { name: 'Core Java' })
  await expect(java.getByRole('link', { name: 'Loops', exact: true })).toHaveAttribute('href', '#/core-java/loops')
  await expect(java.getByText('2 quizzes attempted', { exact: false })).toBeVisible()
  await expect(java.getByRole('link', { name: 'AI Tutor' })).toHaveAttribute('href', '#/tutor?course=core-java&lesson=loops')

  const sql = page.getByRole('article', { name: 'SQL', exact: true })
  await expect(sql.getByText('1 of 4 project milestones', { exact: false })).toBeVisible()
  await expect(sql.getByRole('link', { name: 'Continue course project' })).toHaveAttribute('href', '#/sql/project')
  await expect(page.getByRole('article', { name: 'Spring Boot' }).getByRole('link', { name: 'Review completed project' }))
    .toHaveAttribute('href', '#/spring-boot/project')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.getByRole("button", { name: "View certificate" }).click()
  await expect(page.getByRole("dialog")).toContainText("Spring Boot")
  await page.getByRole("button", { name: "Close", exact: true }).click()
  await page.reload()
  await expect(page.getByText('13 of 72', { exact: true })).toBeVisible()
  await java.getByRole('link', { name: 'Loops', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Loops', exact: true })).toBeVisible()
})
