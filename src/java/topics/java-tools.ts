import type { Topic } from '../types'

export const javaTools: Topic = {
  id: 'jdk-jre-jvm',
  title: 'JDK, JRE and JVM',
  objectives: ['Describe the jobs of the JDK, JRE, and JVM.', 'Identify the tools used to compile and run Java code.'],
  what: 'The Java Development Kit (JDK) contains tools for writing and running Java programs. The Java Runtime Environment (JRE) is the setup needed to run them, including the JVM and standard libraries. The JVM runs bytecode.',
  why: 'Knowing these roles helps you spot a missing compiler, a Java version mismatch, or an error in your code.',
  how: 'Use JDK 17 for this course. Run java -version to check the launcher and javac -version to check the compiler. Some modern Java distributions provide a JDK without offering a separate JRE download.',
  analogy: 'The JDK is the full toolbox in a workshop. The runtime is the setup that runs the finished product, and the JVM is its engine.',
  syntax: 'java -version\njavac -version\njavac Main.java\njava Main',
  example: {
    lines: [
      ['int requiredFeature = 17;', 'Store the Java version the course expects.'],
      ['int runningFeature = Runtime.version().feature();', 'Ask the running Java program for its major version number.'],
      ['System.out.println(runningFeature == requiredFeature);', 'Compare the two versions. The result is true on Java 17.'],
    ],
    output: 'true',
  },
  mistakes: ['JAVA_HOME points to a Java installation. PATH tells the terminal which commands it can find and in what order. Check both when the wrong Java runs.', 'An older JVM may not run a class compiled by a newer JDK unless the compiler targets a compatible version.'],
  predictions: [
    { code: 'System.out.println(Runtime.version().feature());', output: '17', explanation: 'The major version is 17 on Java 17. It changes if you run a different Java release.' },
    { code: 'System.out.println(Runtime.version().feature() >= 17);', output: 'true', explanation: 'On Java 17, 17 is equal to 17, so the comparison is true.' },
  ],
  debugging: [
    { code: 'System.out.println(Runtime.version().features());', fix: 'System.out.println(Runtime.version().feature());', output: '17', explanation: 'The method is called feature(), with no s. On Java 17 it returns 17.' },
    { code: 'int target = "17";\nSystem.out.println(target);', fix: 'int target = 17;\nSystem.out.println(target);', output: '17', explanation: 'Use the number 17 for an int. Double quotes make it text.' },
  ],
  interview: [
    ['What does the JDK provide?', 'Tools for developing and running Java, including the javac compiler.'],
    ['What does the JRE provide?', 'The JVM and libraries a Java program needs to run.'],
    ['What does the JVM run?', 'Java bytecode.'],
    ['How do you check the compiler version?', 'Run javac -version.'],
    ['Why might you see UnsupportedClassVersionError?', 'The Java runtime does not support the version of the class file.'],
  ],
  quiz: [
    ['Which kit includes javac?', ['JDK', 'JVM bytecode', 'Text editor'], 0, 'javac is a development tool included in the JDK.'],
    ['What term describes the JVM and runtime libraries together?', ['Source code', 'JRE', 'Identifier'], 1, 'The JRE is the environment needed to run an app.'],
    ['How do you check the launcher version?', ['javac Main.java', 'java Main', 'java -version'], 2, 'java -version prints the launcher version.'],
    ['Which tool creates a .class file?', ['javac', 'println', 'JRE'], 0, 'javac compiles source code into bytecode.'],
    ['What does Runtime.version().feature() return on Java 17?', ['8', '17', 'Unpredictable'], 1, 'The feature version is the major release number.'],
  ],
  assignment: 'Run java -version and javac -version. Note both results, then compile and run the example. If the versions differ, check which tools your terminal finds on PATH.',
}
