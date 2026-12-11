import type { Topic } from '../types'

export const variables: Topic = {
  id: 'variables',
  title: 'Variables and Data Types',
  objectives: ['Declare a variable and give it a starting value.', 'Choose between int, double, boolean, char, and String.'],
  what: 'A variable is a named place to store a value. int, double, boolean, and char are primitive types, which hold simple values directly. String is a reference type, which refers to an object that holds text.',
  why: 'A clear type shows what a value means. It also lets the compiler catch some wrong assignments.',
  how: 'Write the type, name, and starting value. Give a local variable a value before reading it. Use double quotes for text and single quotes for a simple char.',
  analogy: 'On an attendance sheet, the student count is a whole number, a grade can be one character, and attendance can be true or false.',
  syntax: 'int count = 2;\ndouble distance = 1.5;\nboolean ready = true;\nchar grade = \'A\';\nString name = "Asha";',
  example: {
    lines: [
      ['int sessions = 3;', 'Store the whole number of sessions completed.'],
      ['double hours = 1.5;', 'Store the length of each session in hours.'],
      ['boolean goalMet = sessions >= 3;', 'Store the true or false result of the comparison.'],
      ['System.out.println(sessions * hours);', 'Java converts the int to double for this calculation and prints the total hours.'],
      ['System.out.println(goalMet);', 'Print whether the goal was met.'],
    ],
    output: '4.5\ntrue',
  },
  mistakes: ['You cannot assign 1.5 to an int without converting it.', 'Declaring a local variable is not enough. Give it a value before using it.'],
  predictions: [
    { code: 'int count = 2;\ncount = 5;\nSystem.out.println(count);', output: '5', explanation: 'The new assignment replaces the previous value.' },
    { code: 'char grade = \'B\';\nSystem.out.println("Grade: " + grade);', output: 'Grade: B', explanation: 'With a String on the left, + joins the character to the text.' },
  ],
  debugging: [
    { code: 'int minutes;\nSystem.out.println(minutes);', fix: 'int minutes = 30;\nSystem.out.println(minutes);', output: '30', explanation: 'Give the local variable a value before printing it.' },
    { code: 'boolean ready = 1;\nSystem.out.println(ready);', fix: 'boolean ready = true;\nSystem.out.println(ready);', output: 'true', explanation: 'A Java boolean must use true or false. The numbers 1 and 0 are not boolean values.' },
  ],
  interview: [
    ['How do declaration and initialization differ?', 'A declaration gives a variable its name and type. Initialization gives it its first value.'],
    ['Is String a primitive type?', 'No. String is a reference type.'],
    ['What values can a boolean hold?', 'true and false.'],
    ['How large is a char?', 'It is a 16-bit UTF-16 code unit, a unit in Java\'s text encoding.'],
    ['When must a local variable get a value?', 'Assign it before reading it on every path through the code.'],
  ],
  quiz: [
    ['Which type holds 1.5 without a cast?', ['int', 'double', 'boolean'], 1, 'Java treats a decimal literal as double by default.'],
    ['Which one is a valid char literal?', ['"A"', "'A'", 'A'], 1, 'Single quotes mark a char literal.'],
    ['Which one is a reference type?', ['int', 'boolean', 'String'], 2, 'String refers to a text object.'],
    ['Which value can you assign to a boolean?', ['true', '1', '"true"'], 0, 'true is a boolean literal.'],
    ['What happens if you print x right after int x;?', ['Prints 0', 'Compile error', 'Prints null'], 1, 'Java does not let you read a local variable before assigning it.'],
  ],
  assignment: 'Build a study tracker. Store the student\'s name, sessions attended, hours per session, and goal status. Print the name, total hours, and status on three lines.',
}
