export const tutorRoute = '#/tutor'

export function tutorHref(courseId: string, lessonId: string) {
  return `${tutorRoute}?${new URLSearchParams({ course: courseId, lesson: lessonId })}`
}
