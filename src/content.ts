import { Bug, Coffee, Database, Leaf, ListChecks, Sparkles, Terminal } from 'lucide-react'
import { tutorRoute } from './tutor/routes'
import { catalog } from './courses/catalog'

export const navigation = [
  { label: 'Home', href: '#home' },
  { label: 'Courses', href: '#courses' },
  { label: 'Practice', href: '#practice' },
  { label: 'AI Tutor', href: tutorRoute },
  { label: 'My learning', href: '#/learning' },
  { label: 'About', href: '#about' },
]

const courseIcons = [Coffee, Database, Leaf, Sparkles] as const

export const courses = catalog.slice(0, courseIcons.length).map((course, index) => ({
  course,
  icon: courseIcons[index],
  get difficulty() { return course.level },
}))

export const heroExercise = {
  choices: ['12', '34', '7'],
  answer: '34',
  explanation: 'Java evaluates these + operations from left to right. Because the first value is a string, Java appends 3 and then 4 as text instead of adding the numbers.',
}

export const exercises = [
  {
    title: 'Predict the Output',
    description: 'Read a short Java snippet and predict what it prints.',
    icon: Terminal,
    prompt: 'What does this code print?',
    code: 'int score = 4;\nSystem.out.println(score * 2 + 1);',
    choices: ['8', '9', '12'],
    answer: '9',
    explanation: 'Java multiplies 4 by 2 before adding 1.',
  },
  {
    title: 'Debug the Code',
    description: 'Spot a common coding mistake and choose the fix.',
    icon: Bug,
    prompt: 'Which change lets this loop visit every array element safely?',
    code: 'int[] scores = {4, 8, 9};\nfor (int i = 0; i <= scores.length; i++) {\n    System.out.println(scores[i]);\n}',
    choices: ['Change <= to <', 'Start at i = 1', 'Use i--'],
    answer: 'Change <= to <',
    explanation: 'The last valid index is scores.length - 1 because array indices start at zero.',
  },
  {
    title: 'Practice Quiz',
    description: 'Check your understanding with a quick question.',
    icon: ListChecks,
    prompt: 'Which SQL clause filters rows before grouping?',
    choices: ['ORDER BY', 'HAVING', 'WHERE'],
    answer: 'WHERE',
    explanation: 'WHERE filters individual rows before GROUP BY. HAVING filters the resulting groups.',
  },
]
