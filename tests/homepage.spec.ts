import { expect, test } from '@playwright/test'

test('shows four, two, and one course columns without horizontal overflow', async ({ page }) => {
  await page.goto('./#courses')
  const cards = page.locator('#courses article')
  await expect(cards).toHaveCount(4)

  for (const [width, columns] of [[1440, 4], [820, 2], [390, 1]]) {
    await page.setViewportSize({ width, height: 850 })
    const boxes = await cards.evaluateAll((items) => items.map((item) => {
      const { x, y, right, bottom, height } = item.getBoundingClientRect()
      return { x, y, right, bottom, height }
    }))
    expect(new Set(boxes.map(({ x }) => x)).size).toBe(columns)
    expect(new Set(boxes.map(({ height }) => height)).size).toBe(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    for (let index = 1; index < boxes.length; index++) {
      const previous = boxes[index - 1]
      const current = boxes[index]
      expect(current.y > previous.y ? current.y - previous.bottom : current.x - previous.right).toBeGreaterThan(0)
    }
  }
})

test('loads the homepage and follows the desktop navigation', async ({ page }) => {
  await page.goto('./')
  await expect(page).toHaveTitle(/CodeKarke AI/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Learn by Doing\..*Build with AI\./)
  await expect(page.getByText('Java code snippet', { exact: true })).toBeVisible()

  const startLearning = page.getByRole('link', { name: 'Start Learning' })
  const tryPractice = page.getByRole('link', { name: 'Try Practice' })
  await expect(startLearning).toHaveCSS('background-color', 'rgb(6, 78, 74)')
  const startBox = (await startLearning.boundingBox())!
  const practiceBox = (await tryPractice.boundingBox())!
  expect(practiceBox.height).toBe(startBox.height)
  expect(practiceBox.x - (startBox.x + startBox.width)).toBe(20)
  await tryPractice.click()
  await expect(page).toHaveURL(/#practice$/)
  await startLearning.click()
  await expect(page).toHaveURL(/#courses$/)
  await expect(page.getByRole('link', { name: 'Start Course', exact: true })).toHaveCount(4)

  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  for (const [label, id] of [['Practice', 'practice'], ['Courses', 'courses'], ['About', 'about'], ['Home', 'home']]) {
    await nav.getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(`./#${id}`)
    await expect(page.locator(`#${id}`)).toBeInViewport()
  }
})

test('loads the logo and favicon from the site path', async ({ page }) => {
  await page.goto('./')
  const base = new URL('./', page.url())
  const logos = page.locator('img.brand-icon')
  await expect(logos).toHaveCount(2)

  for (const logo of await logos.all()) {
    await expect(logo).toHaveJSProperty('complete', true)
    expect(await logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    const src = await logo.evaluate((image: HTMLImageElement) => image.currentSrc)
    // Vite may inline a small SVG instead of serving it as a separate file.
    expect(src.startsWith(base.href) || src.startsWith('data:image/svg+xml,')).toBe(true)
  }

  const favicon = await page.locator('link[rel="icon"]').evaluate((link: HTMLLinkElement) => link.href)
  expect(favicon).toContain(base.href)
  const response = await page.request.get(favicon)
  await expect(response).toBeOK()
  expect(response.headers()['content-type']).toContain('image/svg+xml')
})

test('checks wrong and correct predictions and clears stale feedback', async ({ page }) => {
  await page.goto('./')
  const checkAnswer = page.getByRole('button', { name: 'Check answer' })
  const feedback = page.getByRole('status')
  await expect(checkAnswer).toBeDisabled()

  await page.getByRole('radio', { name: 'Total: 12' }).check()
  await checkAnswer.click()
  await expect(feedback).toContainText('Incorrect. The answer is Total: 34.')
  await expect(feedback.locator('[data-result="incorrect"]')).toBeVisible()
  await expect(feedback).toContainText('Java appends 3 and then 4 as text')
  await expect(feedback).not.toContainText(/Total: 34[\s\S]*Total: 34/)

  await page.getByRole('radio', { name: 'Total: 34' }).check()
  await expect(feedback).toBeEmpty()
  await checkAnswer.click()
  await expect(feedback).toContainText('Correct!')
  await expect(feedback.locator('[data-result="correct"]')).toBeVisible()
  await expect(feedback).toContainText('Java appends 3 and then 4 as text')
})

test('opens and closes mobile navigation and follows a link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  const startBox = (await page.getByRole('link', { name: 'Start Learning' }).boundingBox())!
  const practiceBox = (await page.getByRole('link', { name: 'Try Practice' }).boundingBox())!
  expect(practiceBox.height).toBe(startBox.height)
  expect(practiceBox.x).toBe(startBox.x)
  expect(practiceBox.y - (startBox.y + startBox.height)).toBe(20)
  const toggle = page.getByRole('button', { name: /navigation/ })
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav).toBeHidden()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')

  await toggle.click()
  await expect(nav).toBeVisible()
  await expect(toggle).toHaveAccessibleName('Close navigation')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await toggle.click()
  await expect(nav).toBeHidden()

  await toggle.click()
  await nav.getByRole('link', { name: 'Practice' }).click()
  await expect(page).toHaveURL(/#practice$/)
  await expect(nav).toBeHidden()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('opens a named practice exercise and shows feedback for both answers', async ({ page }) => {
  await page.goto('./#practice')
  const exercise = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Debug the Code' }) })
  const disclosure = exercise.locator('summary')
  for (const title of ['Predict the Output', 'Debug the Code', 'Practice Quiz']) {
    await expect(page.locator('summary').and(page.getByLabel(`Try exercise: ${title}`, { exact: true }))).toHaveCount(1)
  }

  await disclosure.focus()
  await page.keyboard.press('Enter')
  await exercise.getByRole('radio', { name: 'Start at i = 1' }).check()
  await expect(exercise.getByText('Try again.')).toBeVisible()
  await exercise.getByRole('radio', { name: 'Change <= to <' }).check()
  await expect(exercise.getByText(/Correct! The last valid index/)).toBeVisible()
})
