import type { Topic } from '../types'

export const introduction: Topic = {
  id: 'introduction',
  title: 'Introduction to Java',
  objectives: ['Tell the difference between source code and bytecode.', 'Identify the steps for compiling and running a program.', 'Print a message in the terminal.'],
  what: 'Java is a programming language. Source code is the code you write in a .java file. A compiler turns it into bytecode, a set of instructions the Java Virtual Machine (JVM) can run.',
  why: 'The same bytecode can run on different operating systems if they have a compatible JVM and the libraries the program needs.',
  how: 'Install the Java Development Kit (JDK) 17. Create Main.java. In a terminal, run javac Main.java to compile it, then java Main to run it.',
  analogy: 'Think of a recipe in a standard format. Different kitchens can follow it with their own tools. The recipe is like bytecode, and each kitchen is like a JVM.',
  syntax: 'javac Main.java\njava Main',
  example: {
    lines: [
      ['System.out.println("Namaste, Java!");', 'println prints the greeting (Hello, Java!) and starts a new line.'],
      ['System.out.println("Aaj mera pehla lesson hai.");', 'The second message means “Today is my first lesson.” It appears on the next line.'],
    ],
    output: 'Namaste, Java!\nAaj mera pehla lesson hai.',
  },
  mistakes: ['Use java Main instead of java Main.class. The launcher takes the class name here.', 'Java is case-sensitive. Write System with a capital S.'],
  predictions: [
    { code: 'System.out.print("Core");\nSystem.out.println(" Java");', output: 'Core Java', explanation: 'print leaves the cursor on the same line, so the next message joins it.' },
    { code: 'System.out.println("7 + 2");\nSystem.out.println(7 + 2);', output: '7 + 2\n9', explanation: 'Java prints the characters inside quotes as text. Outside the quotes, it adds the two numbers.' },
  ],
  debugging: [
    { code: 'system.out.println("Hi");', fix: 'System.out.println("Hi");', output: 'Hi', explanation: 'System starts with a capital S.' },
    { code: 'System.out.println(Namaste);', fix: 'System.out.println("Namaste");', output: 'Namaste', explanation: 'Without quotes, Java looks for a name called Namaste. Put the word in double quotes to print it as text.' },
  ],
  interview: [
    ['What is the extension of a Java source file?', '.java.'],
    ['Where does the compiler save bytecode?', 'In a .class file.'],
    ['What does platform independence mean?', 'The same bytecode can run on different operating systems with a compatible JVM.'],
    ['What does javac do?', 'It compiles Java source code into bytecode.'],
    ['How do print and println differ?', 'println starts a new line after printing. print stays on the same line.'],
  ],
  quiz: [
    ['What is the extension of a Java source file?', ['.class', '.java', '.exe'], 1, 'Java source code goes in a .java file.'],
    ['What runs Java bytecode?', ['JVM', 'Text editor', 'Terminal'], 0, 'The Java Virtual Machine (JVM) runs bytecode.'],
    ['Which command compiles Main.java?', ['java Main', 'java Main.class', 'javac Main.java'], 2, 'javac starts the compiler.'],
    ['What does System.out.println("2+2") print?', ['4', '2+2', 'Error'], 1, 'The quotes make 2+2 text.'],
    ['Which method prints without adding a new line?', ['print', 'println', 'javac'], 0, 'print does not add a line break.'],
  ],
  assignment: 'Print your name, your city, and one reason you want to learn Java on three separate lines. Compile and run the program, then compare the output with what you expected.',
}
