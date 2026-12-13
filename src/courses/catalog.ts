import { sqlPractice, springPractice, aiPractice, jsPractice, webPractice, pythonPractice, gitPractice, linuxPractice, networkPractice } from './practice'
import { topics } from '../java/curriculum'
import { javaContinued } from './java-continued'
import { sql } from './sql'
import { spring } from './spring'
import { ai } from './ai'
import { git, linux, networking } from './foundations/tools'
import { javascript, python, web } from './foundations/programming'

export const categories = ['Programming', 'Web development', 'Backend and data', 'Developer tools', 'Infrastructure', 'AI'] as const
export const levels = ['Beginner', 'Intermediate'] as const

import type { Topic } from '../java/types'
import type { GuidedLesson } from './guided'

export interface CourseDefinition {
  id: string
  title: string
  description: string
  category: typeof categories[number]
  level: typeof levels[number]
  language: string
  lessons: (Topic | GuidedLesson)[]
}

export const catalog: CourseDefinition[] = [
  {
    id: 'core-java', title: 'Core Java',
    description: 'Write your first Java program, then work with objects, collections, threads and databases.',
    category: 'Programming', level: 'Beginner',
    language: 'java', lessons: [...topics, ...javaContinued],
  },
  {
    id: 'sql', title: 'SQL',
    description: 'Query a task database with filters, joins and aggregates, then update it inside a transaction.',
    category: 'Backend and data', level: 'Beginner',
    language: 'sql', lessons: [...sql, ...sqlPractice],
  },
  {
    id: 'spring-boot', title: 'Spring Boot',
    description: 'Build and test a task API with Spring Boot, JSON responses and request validation.',
    category: 'Backend and data', level: 'Intermediate',
    language: 'java', lessons: [...spring, ...springPractice],
  },
  {
    id: 'ai-assisted-development', title: 'AI-Assisted Development',
    description: 'Write requirements, review AI suggestions and verify changes with executable checks.',
    category: 'AI', level: 'Intermediate',
    language: 'text', lessons: [...ai, ...aiPractice],
  },
  {
    id: 'git', title: 'Git and Collaboration', category: 'Developer tools', level: 'Beginner',
    description: 'Track changes, collaborate with branches and review changes safely.', language: 'text', lessons: [...git, ...gitPractice],
  },
  {
    id: 'linux', title: 'Linux Command Line', category: 'Infrastructure', level: 'Beginner',
    description: 'Navigate files, compose commands and read permissions in the shell.', language: 'text', lessons: [...linux, ...linuxPractice],
  },
  {
    id: 'networking', title: 'Networking and HTTP', category: 'Infrastructure', level: 'Beginner',
    description: 'Understand DNS, ports, HTTP responses and diagnose services you run.', language: 'text', lessons: [...networking, ...networkPractice],
  },
  {
    id: 'web', title: 'HTML, CSS and Accessibility', category: 'Web development', level: 'Beginner',
    description: 'Build semantic, responsive pages with accessible forms.', language: 'text', lessons: [...web, ...webPractice],
  },
  {
    id: 'javascript', title: 'JavaScript Fundamentals', category: 'Web development', level: 'Beginner',
    description: 'Transform data, test functions and handle asynchronous requests.', language: 'text', lessons: [...javascript, ...jsPractice],
  },
  {
    id: 'python', title: 'Python Fundamentals', category: 'Programming', level: 'Beginner',
    description: 'Write Python scripts with control flow, dictionaries and CSV files.', language: 'text', lessons: [...python, ...pythonPractice],
  },
]
