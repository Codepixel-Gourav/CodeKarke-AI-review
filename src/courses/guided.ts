import type { Topic } from '../java/types'

export interface GuidedLesson {
  id: string
  title: string
  explanation: string
  example: string
  walkthrough: string
  assignment: string
  quiz: Topic['quiz']
}

export function lesson(
  id: string, title: string, explanation: string, example: string,
  walkthrough: string, assignment: string, question: Topic['quiz'][number],
): GuidedLesson {
  return { id, title, explanation, example, walkthrough, assignment, quiz: [question] }
}
