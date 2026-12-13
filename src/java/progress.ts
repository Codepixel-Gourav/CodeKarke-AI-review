import { progressStorage } from '../account/storage'
import { useEffect, useState } from 'react'
import type { CourseDefinition } from '../courses/catalog'

interface Progress {
  completed: string[]
  last: string | null
  scores: Record<string, number>
}

const storageKey = (course: CourseDefinition) => `codekarke.${course.id}.progress.v1`
const emptyProgress: Progress = { completed: [], last: null, scores: {} }

export function progressPercentage(completed: number, total: number) {
  return Math.round(completed / total * 100)
}

export function readCourseProgress(course: CourseDefinition): Progress {
  const isTopic = (id: unknown): id is string => course.lessons.some((lesson) => lesson.id === id)
  try {
    const saved: Partial<Progress> | null = JSON.parse(progressStorage().getItem(storageKey(course)) ?? 'null')
    const completed = Array.isArray(saved?.completed) ? [...new Set(saved.completed.filter(isTopic))] : []
    const scores = Object.fromEntries(course.lessons.flatMap(({ id, quiz }) => {
      const score = saved?.scores?.[id]
      return typeof score === 'number' && Number.isInteger(score) && score >= 0 && score <= quiz.length ? [[id, score]] : []
    }))

    return { completed, last: isTopic(saved?.last) ? saved.last : null, scores }
  } catch {
    return emptyProgress
  }
}

export function useCourseProgress(course: CourseDefinition, topicId?: string) {
  const [progress, setProgress] = useState(() => readCourseProgress(course))
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    if (topicId) setProgress((current) => current.last === topicId ? current : { ...current, last: topicId })
  }, [topicId])

  useEffect(() => {
    try {
      progressStorage().setItem(storageKey(course), JSON.stringify(progress))
    } catch {
      setStorageError(true)
    }
  }, [course, progress])

  return {
    progress,
    storageError,
    toggleCompleted: (id: string) => setProgress((current) => ({
      ...current,
      completed: current.completed.includes(id)
        ? current.completed.filter((completed) => completed !== id)
        : [...current.completed, id],
    })),
    saveScore: (id: string, score: number) => setProgress((current) => ({
      ...current,
      scores: { ...current.scores, [id]: score },
    })),
    reset: () => setProgress(emptyProgress),
  }
}
