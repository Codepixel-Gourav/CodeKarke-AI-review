export interface Topic {
  id: string
  title: string
  objectives: string[]
  what: string
  why: string
  how: string
  analogy: string
  syntax: string
  example: { lines: [code: string, explanation: string][]; output: string }
  mistakes: string[]
  predictions: { code: string; output: string; explanation: string }[]
  debugging: { code: string; fix: string; output: string; explanation: string }[]
  interview: [question: string, answer: string][]
  quiz: [question: string, choices: string[], correctIndex: number, explanation: string][]
  assignment: string
}

export function javaProgram(statements: string) {
  const body = statements.split('\n').map((line) => `    ${line}`).join('\n')
  return `public class Main {\n  public static void main(String[] args) {\n${body}\n  }\n}`
}
