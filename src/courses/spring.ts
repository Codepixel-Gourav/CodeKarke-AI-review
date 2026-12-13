import { lesson } from './guided'

export const spring = [
  lesson('setup', 'Create a Spring Boot App',
    'Generate a Maven project at start.spring.io with Spring Boot 4.x, Java 17 or newer, and Spring Web. Use the generated project package for the application class and the controllers that follow.',
    `package learning.tasks;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TasksApplication {
  public static void main(String[] args) {
    SpringApplication.run(TasksApplication.class, args);
  }
}`,
    'Use group learning and artifact tasks for this package, or adapt the package to match your generated project. Run ./mvnw spring-boot:run (mvnw.cmd spring-boot:run on Windows). The default server port is 8080.',
    'Run the generated test with ./mvnw test. Change server.port in application.properties and confirm the server starts on the new port, then restore it.',
    ['Which annotation marks the application class?', ['@RestController', '@GetMapping', '@SpringBootApplication'], 2, 'SpringBootApplication enables Boot configuration and component scanning.']),
  lesson('rest', 'Return JSON from a REST Endpoint',
    'A REST controller handles HTTP requests. Spring Web maps requests using annotations and converts Java objects to JSON for responses.',
    `package learning.tasks;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/tasks")
public class TaskController {
  record Task(long id, String title) {}

  @GetMapping("/{id}")
  Task find(@PathVariable("id") long id) {
    return new Task(id, "Review code");
  }
}`,
    'Save as TaskController.java in the application package. A GET request to /tasks/1 returns {"id":1,"title":"Review code"}. The path variable supplies the ID.',
    'Add a GET /tasks method returning a list of two tasks. Check that the response is a JSON array.',
    ['Which annotation binds 1 from /tasks/1?', ['@RestController', '@PathVariable', '@RequestMapping'], 1, 'PathVariable reads the named dynamic part of the path.']),
  lesson('validation', 'Validate Requests and Return Status Codes',
    'HTTP status codes tell clients the outcome. Return 400 for invalid client input and 404 for an unknown resource. Parse request JSON with @RequestBody.',
    `// Add this inside TaskController.
record PreviewRequest(String title) {}

@PostMapping("/preview")
Task preview(@RequestBody PreviewRequest input) {
  if (input.title() == null || input.title().isBlank()) {
    throw new org.springframework.web.server.ResponseStatusException(
        org.springframework.http.HttpStatus.BAD_REQUEST, "Title is required");
  }
  return new Task(0, input.title().strip());
}`,
    'Send a POST to /tasks/preview with Content-Type application/json and body {"title":"  Review code  "}. The response has ID 0 and trimmed title. A blank title yields 400.',
    'Update GET /tasks/{id} to return 404 for unknown IDs. Exercise the happy path and invalid input using curl or an HTTP client.',
    ['What status should a blank title produce?', ['200', '400', '404'], 1, 'The request is invalid, so the controller returns Bad Request.']),
  lesson('testing', 'Test Your Task API',
    'Automate checks for important behavior. MockMvc drives Spring MVC through request mapping and serialization without requiring a separate server.',
    `// For the Spring Boot 4.x setup, add spring-boot-starter-webmvc-test
// with test scope. Put this class under src/test/java/learning/tasks.
package learning.tasks;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TaskController.class)
class TaskControllerTest {
  @Autowired MockMvc mvc;

  @Test
  void returnsTask() throws Exception {
    mvc.perform(get("/tasks/1"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.title").value("Review code"));
  }
}`,
    'Run ./mvnw test. The MVC slice checks the status and JSON title for task 1.',
    'Build an in-memory task API with create, list and find operations. Write tests for creating a valid task, rejecting blank titles and returning 404 for unknown IDs.',
    ['What does jsonPath("$.title") inspect?', ['An HTTP header', 'The response JSON title', 'The URL path'], 1, 'JSONPath selects the title property from the response body.']),
]
