import type { Topic } from '../types'

export const casting: Topic = {
  id: 'type-casting',
  title: 'Type Casting',
  objectives: ['Spot widening and narrowing conversions.', 'Predict how the position of a cast changes the result.'],
  what: 'A conversion changes a value to another type. Going from int to double is widening, and Java can do it automatically. Going from double to int is narrowing and needs an explicit cast such as (int).',
  why: 'Conversions help you keep decimal values in averages or count only whole units when needed.',
  how: 'Put (targetType) before the value or expression you want to convert. To keep the fraction in division, convert one value to double first. Use Math.round when you need rounding.',
  analogy: 'If you count only whole litres in 9.75 litres, you get 9. Rounding to the nearest litre follows a different rule.',
  syntax: 'double price = 9;\nint whole = (int) 9.75;\ndouble average = (double) 5 / 2;',
  example: {
    lines: [
      ['int items = 5;', 'Store the number of items.'],
      ['double perBox = (double) items / 2;', 'Convert items to double before dividing. The result is 2.5.'],
      ['int wholePerBox = (int) perBox;', 'Convert to int, which drops the fractional part.'],
      ['System.out.println(perBox);', 'Print the decimal value.'],
      ['System.out.println(wholePerBox);', 'Print the whole part.'],
    ],
    output: '2.5\n2',
  },
  mistakes: ['(double) (5 / 2) divides the integers first, then converts 2 to 2.0.', 'Casting is not rounding. (int) -2.9 gives -2.'],
  predictions: [
    { code: 'System.out.println((int) -2.9);', output: '-2', explanation: 'Converting double to int removes the fractional part toward zero.' },
    { code: 'System.out.println((double) (7 / 2));', output: '3.0', explanation: 'The parentheses cause integer division to happen before the cast.' },
  ],
  debugging: [
    { code: 'int whole = 9.75;\nSystem.out.println(whole);', fix: 'int whole = (int) 9.75;\nSystem.out.println(whole);', output: '9', explanation: 'Use an explicit cast to show that you mean to drop the fraction.' },
    { code: 'double avg = (double) (7 / 2);\nSystem.out.println(avg);', fix: 'double avg = (double) 7 / 2;\nSystem.out.println(avg);', output: '3.5', explanation: 'Convert one value to double before dividing so the fraction is kept.' },
  ],
  interview: [
    ['What is an example of widening?', 'Assigning an int to a double variable.'],
    ['What is an example of narrowing?', '(int) 9.75 gives 9.'],
    ['What happens when you cast -2.9 to int?', 'You get -2. Java drops the fractional part toward zero.'],
    ['Why might an average still lose its fraction after a cast?', 'If integer division already discarded the fraction, casting the result cannot bring it back.'],
    ['Can you use (int) to convert the String "42"?', 'No. Use Integer.parseInt("42") to read the digits as an integer.'],
  ],
  quiz: [
    ['Which conversion needs an explicit cast?', ['int to double', 'double to int', 'int to int'], 1, 'Converting double to int is narrowing.'],
    ['What is (int) 6.9?', ['7', '6.9', '6'], 2, 'The cast drops the fractional part.'],
    ['What is (double) 5 / 2?', ['2.5', '2.0', '2'], 0, 'The left value becomes a double before the division.'],
    ['What is (double) (5 / 2)?', ['2.5', '2.0', '5.0'], 1, 'Java converts the integer result 2 to a double afterward.'],
    ['How do you read "42" as an int?', ['(int) "42"', 'Boolean.parseBoolean("42")', 'Integer.parseInt("42")'], 2, 'parseInt reads digit text and returns an integer.'],
  ],
  assignment: 'Share 7 tasks between 2 learners. Print the result of integer division, the decimal average, and the whole part of that average. Explain why the three outputs differ.',
}
