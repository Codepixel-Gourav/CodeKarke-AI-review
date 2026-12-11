import { topics } from '../java/curriculum'
import { javaContinued } from './java-continued'
import { sql } from './sql'
import { spring } from './spring'
import { ai } from './ai'

export const catalog = [
  {
    id: 'core-java', title: 'Core Java',
    description: 'Write your first Java program, then work with objects, collections, threads and databases.',
    language: 'java', lessons: [...topics, ...javaContinued],
  },
  {
    id: 'sql', title: 'SQL',
    description: 'Query a task database with filters, joins and aggregates, then update it inside a transaction.',
    language: 'sql', lessons: sql,
  },
  {
    id: 'spring-boot', title: 'Spring Boot',
    description: 'Build and test a task API with Spring Boot, JSON responses and request validation.',
    language: 'java', lessons: spring,
  },
  {
    id: 'ai-assisted-development', title: 'AI-Assisted Development',
    description: 'Write requirements, review AI suggestions and verify changes with executable checks.',
    language: 'text', lessons: ai,
  },
] as const

export type CourseDefinition = (typeof catalog)[number]
