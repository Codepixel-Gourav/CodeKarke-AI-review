import { lesson } from './guided'
import { javaProgram } from '../java/types'

export const javaContinued = [
  lesson('conditions', 'Conditional Statements',
    'Use if, else if and else to choose a branch. Java runs the first branch whose condition is true, or the final else when no condition matches.',
    javaProgram(`int score = 72;
if (score >= 90) {
  System.out.println("Distinction");
} else if (score >= 60) {
  System.out.println("Pass");
} else {
  System.out.println("Try again");
}`),
    'The program prints Pass. With overlapping thresholds, check the most restrictive threshold first.',
    'Run the example with scores of 59, 60, 89 and 90. Add a guard for scores outside 0–100.',
    ['Which score reaches the final else?', ['59', '60', '90'], 0, '59 is below both thresholds.']),
  lesson('loops', 'Loops',
    'A for loop groups initialization, the continuation condition and the update. Use a while loop when the next iteration depends on changing state rather than a known range.',
    javaProgram(`int total = 0;
for (int n = 1; n <= 4; n++) {
  total += n;
}
System.out.println(total);`),
    'The accumulator starts at zero and receives 1, 2, 3 and 4. The output is 10.',
    'Sum the even integers from 2 to 20. Then write the same loop with while.',
    ['How many times does the body run?', ['3', '4', '5'], 1, 'n takes the values 1 through 4.']),
  lesson('arrays', 'Arrays',
    'An array holds a fixed number of values of the same declared type. Positions start at zero. Use length to find the number of elements.',
    javaProgram(`int[] scores = {4, 8, 9};
int best = scores[0];
for (int score : scores) {
  if (score > best) best = score;
}
System.out.println(best);`),
    'The enhanced for loop reads each element. The output is 9. Initializing from the first element also works when every score is negative.',
    'Move this logic into a method. Decide how to handle empty arrays before reading index zero.',
    ['What is the last valid index?', ['1', '2', '3'], 1, 'The last index of a three-element array is 3 - 1.']),
  lesson('strings', 'Strings',
    'Strings are immutable. Operations such as strip and toLowerCase return a value that you can assign to another variable. Use equals to compare contents.',
    javaProgram(`String raw = "  Java  ";
String cleaned = raw.strip().toLowerCase(java.util.Locale.ROOT);
System.out.println(cleaned.equals("java"));
System.out.println(raw.length());`),
    'The program prints true and then 8. Normalization leaves the original string intact.',
    'Normalize two input strings and report whether they match. Test leading spaces and mixed case.',
    ['Which method compares String contents?', ['length()', 'equals()', 'strip()'], 1, 'equals checks the characters in the strings.']),
  lesson('methods', 'Methods',
    'A method names a task and declares its inputs and return type. A static method can be called from main without creating an object.',
    `public class Main {
  static int square(int value) {
    return value * value;
  }

  public static void main(String[] args) {
    System.out.println(square(5));
  }
}`,
    'The call passes 5 into value and returns 25 to println.',
    'Add an isEven method returning boolean. Try zero, a negative odd number and a positive even number.',
    ['What is the return type of square?', ['void', 'boolean', 'int'], 2, 'The method declaration places int before the method name.']),
  lesson('oop', 'Object-Oriented Programming (OOP)',
    'A class groups state and behavior. Constructors initialize new instances. Encapsulation lets methods protect invariants such as a non-negative balance.',
    `public class Main {
  static class Wallet {
    private int balance;

    void deposit(int amount) {
      if (amount <= 0) throw new IllegalArgumentException("Positive amount required");
      balance = Math.addExact(balance, amount);
    }

    int balance() {
      return balance;
    }
  }

  public static void main(String[] args) {
    Wallet wallet = new Wallet();
    wallet.deposit(50);
    System.out.println(wallet.balance());
  }
}`,
    'The default constructor creates a wallet with a zero balance. The deposit method validates the amount before updating the balance and the example prints 50.',
    'Add a withdraw method that rejects amounts exceeding the balance. Demonstrate that two wallets keep independent balances.',
    ['What restricts direct access to balance from other top-level classes?', ['private', 'static', 'new'], 0, 'A private field is accessible only within its enclosing top-level class.']),
  lesson('exceptions', 'Exception Handling',
    'Exceptions carry failures to a caller. Catch a specific exception when you can recover. Use try-with-resources for objects that must be closed.',
    javaProgram(`String input = "five";
try {
  System.out.println(Integer.parseInt(input));
} catch (NumberFormatException ex) {
  System.out.println("Enter a whole number");
}`),
    'parseInt cannot convert five into a number. The handler prints Enter a whole number.',
    'Try an empty string, a negative integer and a value above Integer.MAX_VALUE. Record which inputs the handler catches.',
    ['Which input causes NumberFormatException?', ['"12"', '"-12"', '"twelve"'], 2, 'The word twelve is outside the numeric syntax accepted by parseInt.']),
  lesson('collections', 'Collections Framework',
    'A List keeps elements in sequence, a Set stores unique elements and a Map associates keys with values. Choose the interface that matches the operation you need.',
    javaProgram(`java.util.Map<String, Integer> counts = new java.util.LinkedHashMap<>();
for (String word : java.util.List.of("java", "sql", "java")) {
  counts.merge(word, 1, Integer::sum);
}
System.out.println(counts);`),
    'merge creates a count on the first occurrence and adds one on later occurrences. LinkedHashMap preserves insertion order and prints {java=2, sql=1}.',
    'Count words in a longer list. Then use LinkedHashSet to retain only unique words in their original order.',
    ['Which interface stores key-value pairs?', ['List', 'Set', 'Map'], 2, 'A Map associates each key with one value.']),
  lesson('java-8', 'Java 8 Features',
    'Java 8 introduced lambdas, method references, streams and Optional. A stream pipeline transforms or selects data before a terminal operation consumes it.',
    javaProgram(`java.util.Arrays.asList("java", "sql", "spring").stream()
    .filter(name -> name.length() > 3)
    .map(String::length)
    .forEach(System.out::println);`),
    'filter keeps java and spring. map replaces each name with its length, and forEach prints 4 then 6.',
    'Collect the names that start with s using Collectors.toList(). Then replace the filter lambda with a method reference to a helper method.',
    ['Which call is terminal in this pipeline?', ['filter', 'map', 'forEach'], 2, 'forEach consumes the elements. filter and map return streams.']),
  lesson('threads', 'Multithreading',
    'A thread has its own execution path. start schedules a new thread and join waits for it to finish. Shared mutable state needs a coordination mechanism.',
    `public class Main {
  public static void main(String[] args) throws InterruptedException {
    Thread worker = new Thread(() -> System.out.println("Working"));
    worker.start();
    worker.join();
    System.out.println("Finished");
  }
}`,
    'The worker prints Working. The main thread waits for it to finish and then prints Finished.',
    'Create two workers and join both before printing Finished. Observe that either worker may print first.',
    ['Which call waits for the worker to finish?', ['start()', 'join()', 'run()'], 1, 'join blocks the caller until the target thread terminates.']),
  lesson('jdbc', 'JDBC',
    'JDBC provides Java interfaces for database access. A driver implements those interfaces for a database. PreparedStatement binds values to SQL placeholders.',
    `import java.sql.DriverManager;

public class Main {
  public static void main(String[] args) throws java.sql.SQLException {
    try (var connection = DriverManager.getConnection("jdbc:h2:mem:lesson");
         var statement = connection.prepareStatement("SELECT UPPER(?) AS greeting")) {
      statement.setString(1, "hello");
      try (var results = statement.executeQuery()) {
        if (results.next()) System.out.println(results.getString("greeting"));
      }
    }
  }
}`,
    'Compile with javac Main.java. With an H2 2.x JDBC JAR named h2.jar in the same directory, run java -cp ".:h2.jar" Main on Linux or macOS, or java -cp ".;h2.jar" Main on Windows. The output is HELLO. The result set, statement and connection close in reverse order.',
    'Bind a different string and change UPPER to LOWER. Explain why the parameter index starts at 1 and why next runs before reading a column.',
    ['Which method binds a string value?', ['getString', 'setString', 'executeQuery'], 1, 'setString assigns a Java string to a parameter position.']),
]
