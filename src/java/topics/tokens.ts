import type { Topic } from '../types'

export const tokens: Topic = {
  id: 'tokens',
  title: 'Java Tokens and Keywords',
  objectives: ['Identify keywords, identifiers, literals, operators, and separators.', 'Choose valid variable names.'],
  what: 'A token is one meaningful piece of code. In int total = 10;, int is a keyword (a word Java reserves), total is an identifier (a name), and 10 is a literal (a value written directly). The = is an operator and the semicolon is a separator.',
  why: 'Knowing the pieces of a statement makes compiler errors easier to read. It also helps you choose clear names.',
  how: 'Start variable names with a letter, use digits after that if needed, and leave out spaces. Java 17 reserves a single underscore. The compiler ignores comments when it reads the program tokens.',
  analogy: 'Think of a class register. The standard column headings are like keywords. Each student\'s name identifies them, and a mark written directly in a cell is like a literal.',
  syntax: 'int totalMarks = 10 + 5;',
  example: {
    lines: [
      ['int totalMarks = 10 + 5;', 'int is a keyword, totalMarks is a name, and 10 and 5 are literals. The + and = symbols are operators.'],
      ['System.out.println(totalMarks);', 'Print the value. The parentheses and semicolon are separators.'],
    ],
    output: '15',
  },
  mistakes: ['Do not use a reserved keyword like class or int as a variable name.', 'totalMarks and TotalMarks are different names.'],
  predictions: [
    { code: 'int score2 = 6;\nSystem.out.println(score2);', output: '6', explanation: 'A name can end with a digit.' },
    { code: 'int marks = 8; // marks = 3;\nSystem.out.println(marks);', output: '8', explanation: 'Everything after // on that line is a comment, so the second assignment does not run.' },
  ],
  debugging: [
    { code: 'int class = 4;\nSystem.out.println(class);', fix: 'int classCount = 4;\nSystem.out.println(classCount);', output: '4', explanation: 'Use a descriptive name like classCount in place of the keyword class.' },
    { code: 'int 2ndScore = 9;\nSystem.out.println(2ndScore);', fix: 'int secondScore = 9;\nSystem.out.println(secondScore);', output: '9', explanation: 'A variable name cannot start with a digit.' },
  ],
  interview: [
    ['What is a token?', 'A meaningful piece of code, such as an identifier or literal.'],
    ['How does a keyword differ from an identifier?', 'A keyword has a fixed role in Java. An identifier is a name you choose.'],
    ['What kind of token is 42?', 'An integer literal.'],
    ['Is Java case-sensitive?', 'Yes. score and Score are different names.'],
    ['Can a variable be named _ in Java 17?', 'No. A single underscore is reserved.'],
  ],
  quiz: [
    ['Which one is a keyword?', ['totalMarks', 'int', '10'], 1, 'int is a reserved keyword for a primitive type.'],
    ['Which one is a valid identifier?', ['9score', 'class', 'score9'], 2, 'score9 starts with a letter and is not a keyword.'],
    ['What kind of token is "Hello"?', ['String literal', 'Keyword', 'Separator'], 0, 'Double quotes make it a text literal.'],
    ['Which separator ends this statement?', ['+', ';', '='], 1, 'A semicolon ends the statement.'],
    ['What is the text after // on the same line?', ['Variable', 'Number', 'Comment'], 2, 'A line comment continues until the end of the line.'],
  ],
  assignment: 'Write int items = 3; and int total = items + 2;. Label each token by category. Print total to check your result.',
}
