import { test, expect } from '@playwright/test'

test('runs JavaScript and SQL in fresh browser workers', async ({ page }) => {
  await page.goto('./#/lab')
  const run = page.getByRole('button', { name: 'Run code' })
  const output = page.getByRole('status')
  await run.click()
  await expect(output).toContainText('Total 50', {timeout: 12000})
  await page.getByLabel('Source code').fill('console.log(typeof fetch, typeof document)')
  await run.click()
  await expect(output).toContainText('undefined undefined')
  await page.getByRole('button', { name: 'SQL' }).click()
  await run.click()
  await expect(output).toContainText('Practice')
})

for (const language of ['Python', 'Java']) {
  test('runs ' + language + ' in the browser', async ({ page }) => {
    test.setTimeout(70000)
    await page.goto('./#/lab')
    await page.getByRole('button', { name: language, exact: true }).click()
    await page.getByRole('button', { name: 'Run code' }).click()
    await expect(page.getByRole('status')).toContainText('Total 50', { timeout: 50000 })
  })
}
