import type { Topic } from '../types'

export const firstProgram: Topic = {
  id: 'first-program',
  title: 'First Java Program',
  objectives: ['Create a Main.java file.', 'Explain the parts of the main method.', 'Print more than one value in the terminal.'],
  what: 'A basic Java 17 program uses a class, which groups code, and a main method, where the program starts. A method is a named block of code that does a job.',
  why: 'Knowing the entry point helps you see which code the Java launcher runs first.',
  how: 'Match the public class name to the file name. Put the statements inside the braces of main. Compile Main.java and run java Main.',
  analogy: 'The main method is like the opening scene of a film. Braces mark where that block begins and ends.',
  syntax: 'public static void main(String[] args) {\n  // Write statements here\n}',
  example: {
    lines: [
      ['String name = "Asha";', 'Store the text Asha in a variable called name.'],
      ['System.out.print("Hello, ");', 'Print the greeting and stay on the same line.'],
      ['System.out.println(name);', 'Print the value of name and start a new line.'],
    ],
    output: 'Hello, Asha',
  },
  mistakes: ['Save public class Main in a file called Main.java.', 'Use lowercase main for the method name. The launcher looks for that exact name.'],
  predictions: [
    { code: 'System.out.println();\nSystem.out.println("Start");', output: '\nStart', explanation: 'The first call prints a blank line, then the second prints Start.' },
    { code: 'String name = "Riya";\nSystem.out.println("Hi " + name);', output: 'Hi Riya', explanation: 'The + operator joins the greeting and the name.' },
  ],
  debugging: [
    { code: 'System.out.println("Ready")', fix: 'System.out.println("Ready");', output: 'Ready', explanation: 'End the method call statement with a semicolon.' },
    { code: 'System.out.println("Welcome";', fix: 'System.out.println("Welcome");', output: 'Welcome', explanation: 'Add the closing parenthesis before the semicolon.' },
  ],
  interview: [
    ['What does main do?', 'The Java launcher starts the program by calling this method.'],
    ['Why is main static?', 'The launcher can call it without creating an instance of Main.'],
    ['What does void mean?', 'The method does not return a value.'],
    ['What is inside String[] args?', 'The arguments, or values, passed on the command line.'],
    ['Which file should contain public class Main?', 'Main.java.'],
  ],
  quiz: [
    ['What is the Java 17 entry method named?', ['Main', 'run', 'main'], 2, 'The name is lowercase main.'],
    ['What is true when calling a static method?', ['You do not need an instance of Main', 'You need two objects', 'You need a print statement'], 0, 'A static method belongs to the class itself.'],
    ['What does void mean?', ['Always returns zero', 'Returns no value', 'Never runs'], 1, 'A void method returns no value.'],
    ['What file name matches public class Main?', ['Start.java', 'main.txt', 'Main.java'], 2, 'The file name must match the public class name.'],
    ['What does println(); do on its own?', ['Compile error', 'A line break', 'Prints null'], 1, 'With no arguments, println only adds a line break.'],
  ],
  assignment: 'Use Main.java to print a simple contact card. Put your name on the first line, your course on the second, and your goal on the third. Build one line with both print and println.',
}
