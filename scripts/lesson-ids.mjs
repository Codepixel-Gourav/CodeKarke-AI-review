// Node 24 can load this data-only TypeScript graph without a separate compiler.
import { registerHooks } from 'node:module'
import { writeFileSync } from 'node:fs'

registerHooks({
  resolve(id, context, next) {
    if (id.startsWith('.') && !id.endsWith('.ts')) return next(id + '.ts', context)
    return next(id, context)
  },
})
const { catalog } = await import('../src/courses/catalog.ts')
const ids = Object.fromEntries(catalog.map(course => [course.id, course.lessons.map(lesson => lesson.id)]))
writeFileSync(new URL('../backend/src/main/resources/lessons.json', import.meta.url), JSON.stringify(ids, null, 2) + '\n')
