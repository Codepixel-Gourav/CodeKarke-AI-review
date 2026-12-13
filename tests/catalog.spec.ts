import { readFileSync } from "node:fs"
import { expect, test } from '@playwright/test'
import { catalog, categories, levels } from '../src/courses/catalog'
import { projects } from '../src/courses/projects'

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

test('published courses have stable unique routes, valid quizzes and complete projects', () => {
  const ids = Object.fromEntries(catalog.map(course => [course.id, course.lessons.map(item => item.id)]))
  expect(JSON.parse(readFileSync("backend/src/main/resources/lessons.json", "utf8"))).toEqual(ids)
  expect(new Set(catalog.map(({ id }) => id)).size).toBe(catalog.length)
  expect(Object.keys(projects).sort()).toEqual(catalog.map(({ id }) => id).sort())
  for (const course of catalog) {
    expect(course.id).toMatch(slug)
    expect(categories).toContain(course.category)
    expect(levels).toContain(course.level)
    expect(course.title.trim()).not.toBe('')
    expect(course.description.trim()).not.toBe('')
    expect(course.lessons.length).toBeGreaterThanOrEqual(3)
    expect(new Set(course.lessons.map(({ id }) => id)).size).toBe(course.lessons.length)
    for (const lesson of course.lessons) {
      expect(lesson.id).toMatch(slug)
      expect(lesson.id).not.toBe('project')
      expect(lesson.title.trim()).not.toBe('')
      expect(lesson.assignment.trim()).not.toBe('')
      expect(lesson.quiz.length).toBeGreaterThan(0)
      for (const [question, choices, answer, explanation] of lesson.quiz) {
        expect(question.trim()).not.toBe('')
        expect(explanation.trim()).not.toBe('')
        expect(choices.length).toBeGreaterThanOrEqual(2)
        expect(new Set(choices.map((choice) => choice.trim())).size).toBe(choices.length)
        expect(choices[answer]?.trim()).toBeTruthy()
        expect(Number.isInteger(answer)).toBe(true)
      }
    }
    const { title, goal, checks, milestones } = projects[course.id]
    expect(title.trim() && goal.trim() && checks.trim()).toBeTruthy()
    expect(milestones.length).toBeGreaterThanOrEqual(3)
    expect(new Set(milestones.map(([id]) => id)).size).toBe(milestones.length)
    for (const [id, description] of milestones) {
      expect(id).toMatch(slug)
      expect(description.trim()).not.toBe('')
    }
  }
})

test('searches lesson topics and filters the course library on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('./#courses')
  await page.getByRole('link', { name: 'Browse all courses' }).click()
  await expect(page.getByRole('heading', { name: 'Course library' })).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('10 courses found')
  await page.getByLabel('Category').selectOption('Web development')
  await expect(page.getByRole('status')).toHaveText('2 courses found')
  await page.getByLabel('Level').selectOption('Intermediate')
  await expect(page.getByRole('status')).toHaveText('0 courses found')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  const search = page.getByRole('searchbox', { name: 'Search courses' })
  await expect(search).toBeFocused()
  await search.fill('async requests')
  await expect(page.getByRole('status')).toHaveText('1 course found')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('link', { name: 'Open JavaScript Fundamentals' }).click()
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { name: 'JavaScript Fundamentals', exact: true })).toBeVisible()
  await main.getByRole('link', { name: 'Continue Learning' }).click()
  await expect(page).toHaveURL('./#/javascript/values')
  await expect(main.getByRole('link', { name: 'Learn with AI Tutor' })).toHaveAttribute('href', '#/tutor?course=javascript&lesson=values')
})
