import { expect, test } from '@playwright/test'

test('teaches a selected lesson, keeps follow-up context and clears a session', async ({ page }) => {
  const calls: Array<{ topic: string; messages: { role: string; content: string }[] }> = []
  await page.route('**/api/tutor', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: { available: true, provider: 'Groq' } })
      return
    }
    calls.push(route.request().postDataJSON())
    await route.fulfill({ json: { text: calls.length === 1
      ? 'A loop repeats a block. What controls when it stops?'
      : 'Correct. The loop stops when its condition is false.' } })
  })
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('./#/core-java/loops')
  await page.getByRole('link', { name: 'Learn with AI Tutor' }).click()
  await expect(page.getByRole('heading', { name: 'AI Tutor', exact: true })).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Loops', exact: true })).toBeVisible()
  await expect(page.getByText(/sent to Groq/)).toBeVisible()
  await page.getByRole('button', { name: 'Teach me from the basics' }).click()
  await expect(page.getByRole('log')).toContainText('What controls when it stops?')
  await page.getByLabel('Your question or answer').fill('The condition.')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('log')).toContainText('Correct.')
  expect(calls[1].topic).toBe('Core Java / Loops')
  expect(calls[1].messages.map(({ role }) => role)).toEqual(['user', 'assistant', 'user'])
  await page.getByRole('button', { name: 'New session' }).click()
  await expect(page.getByRole('log').getByRole('listitem')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('keeps lessons accessible when the tutor is offline', async ({ page }) => {
  await page.route('**/api/tutor', (route) => route.fulfill({ json: { available: false } }))
  await page.goto('./#/tutor?course=sql&lesson=joins')
  await expect(page.getByRole('status')).toContainText('Live tutor is offline')
  await expect(page.getByRole('button', { name: 'Send' })).toHaveCount(0)
  await page.getByText("Show worked example").click()
  await expect(page.locator("pre")).toContainText("LEFT JOIN task_owners")
  await page.getByRole("button", { name: "INNER JOIN" }).click()
  await expect(page.getByText("Try again.", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "LEFT JOIN" }).click()
  await expect(page.getByText("Now try this")).toBeVisible()
  await page.getByRole('link', { name: 'Open lesson' }).click()
  await expect(page).toHaveURL('./#/sql/joins')
})
