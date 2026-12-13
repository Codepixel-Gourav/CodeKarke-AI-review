import { progressStorage } from '../account/storage'
import type { CourseDefinition } from './catalog'
import { projects } from './projects'

export function projectStorageKey(courseId: CourseDefinition['id']) {
  return `codekarke.${courseId}.project.v1`
}

export function readProjectProgress(courseId: CourseDefinition['id']): string[] {
  try {
    const saved: unknown = JSON.parse(progressStorage().getItem(projectStorageKey(courseId)) ?? '[]')
    if (!Array.isArray(saved)) return []
    return projects[courseId].milestones.map(([id]) => id).filter((id) => saved.includes(id))
  } catch {
    return []
  }
}
