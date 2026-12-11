import type { Topic } from '../types'

export const operators: Topic = {
  id: 'operators',
  title: 'Operators',
  objectives: ['Use arithmetic, comparison, and logical operators.', 'Explain precedence and short-circuit evaluation.'],
  what: 'An operator works on values. The + adds numbers, % gives the remainder, and == checks equality. The && is logical AND: it needs both sides to be true.',
  why: 'Operators help you write clear calculations for bills, grades, or eligibility checks.',
  how: 'Use +, -, *, /, and % for arithmetic. Store a comparison result as a boolean. Precedence tells you which operations group first. Use parentheses to make the grouping clear.',
  analogy: 'A cafeteria bill multiplies price by quantity. A student discount might require both a valid ID and a minimum bill.',
  syntax: 'int total = price * quantity;\nboolean eligible = hasId && total >= 100;',
  example: {
    lines: [
      ['int price = 40;', 'Store the price of one item.'],
      ['int quantity = 3;', 'Store the number of items.'],
      ['int total = price * quantity;', 'Multiply price by quantity to get 120.'],
      ['System.out.println(total);', 'Print the bill total.'],
      ['System.out.println(total >= 100 && quantity > 1);', 'Both comparisons are true, so the expression prints true.'],
    ],
    output: '120\ntrue',
  },
  mistakes: ['Use = to assign a value. Use == to compare two values.', 'Dividing two int values drops the fractional part.'],
  predictions: [
    { code: 'System.out.println(2 + 3 * 4);', output: '14', explanation: 'Multiplication groups before addition, so Java calculates 12 + 2.' },
    { code: 'System.out.println(false && (10 / 0 > 1));', output: 'false', explanation: 'When the left side is false, && skips the right side. This is called short-circuit evaluation.' },
  ],
  debugging: [
    { code: 'int score = 10;\nSystem.out.println(score = 5);', fix: 'int score = 10;\nSystem.out.println(score == 5);', output: 'false', explanation: 'Use == to compare. A single = changes score to 5 and the expression then prints 5.' },
    { code: 'double average = 5 / 2;\nSystem.out.println(average);', fix: 'double average = 5.0 / 2;\nSystem.out.println(average);', output: '2.5', explanation: 'Use a double for one value so Java keeps the fraction in the division.' },
  ],
  interview: [
    ['What does % return?', 'The remainder after division.'],
    ['What is 5 / 2 with two int values?', '2. Integer division drops the fractional part.'],
    ['When does && skip the right side?', 'When the left side is false.'],
    ['When does || skip the right side?', 'When the left side is true.'],
    ['What is precedence?', 'It tells you which operations group first. Parentheses can make the grouping clear.'],
  ],
  quiz: [
    ['What is 8 % 3?', ['2', '1', '3'], 0, '8 = 3 * 2 + 2, so the remainder is 2.'],
    ['What is 5 / 2?', ['2.5', '2', '3'], 1, 'Integer division drops the fractional part.'],
    ['What is 2 + 3 * 4?', ['20', '15', '14'], 2, 'Multiplication groups before addition.'],
    ['Which operator needs both conditions to be true?', ['&&', '||', '!='], 0, 'Logical AND requires both conditions to be true.'],
    ['Which operator assigns a value?', ['==', '=', '<='], 1, 'A single equals sign assigns a value to a variable.'],
  ],
  assignment: 'Build a cafeteria receipt. Store the price, quantity, and whether the student has a valid ID. Print the total and whether the student has an ID and owes at least 100.',
}
