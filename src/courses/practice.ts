import { lesson } from './guided'

export const sqlPractice = [
  lesson('windows','Rank Tickets Within Each Queue',
    'A GROUP BY collapses rows into summaries. A window function preserves each ticket and computes a position using only the rows in its queue. Use a second sort key so ties are repeatable.',
    `WITH tickets(id, queue, minutes) AS (
  VALUES (1,'API',45),(2,'API',45),(3,'UI',20)
)
SELECT id, queue,
       ROW_NUMBER() OVER (
         PARTITION BY queue ORDER BY minutes DESC, id ASC
       ) AS position
FROM tickets ORDER BY queue, position;`,
    'API tickets 1 and 2 receive positions 1 and 2. UI ticket 3 gets position 1 because the partition has changed. Without the final ORDER BY the display order is unspecified.',
    'Wrap the result in another query and return only position 1. Add an API ticket with 60 minutes and check that it replaces ticket 1.',
    ['What restarts the numbering?', ['The final ORDER BY','PARTITION BY queue','The id column'],1,'A partition defines the set of rows for the window.']),
  lesson('indexes','Read an SQLite Query Plan',
    'A composite index orders keys from left to right. Filter on its leading column and the remaining keys can already be in the requested order. Check the plan before claiming a performance improvement.',
    `CREATE TABLE inbox(id INTEGER PRIMARY KEY, status TEXT, created INT);
CREATE INDEX by_status_time ON inbox(status, created DESC);
EXPLAIN QUERY PLAN SELECT id FROM inbox
WHERE status = 'open' ORDER BY created DESC LIMIT 5;`,
    'Look for SEARCH using by_status_time. SQLite can stop once it finds five rows. The id aliases the rowid and is available in the index. A tiny table may lead the planner to choose a scan.',
    'Compare the plan before and after adding the index in separate fresh runs. Remove the status filter and check whether SQLite needs a temporary sort.',
    ['Which lookup uses the leading index key?', ['WHERE status = \'open\'','WHERE created > 10 only','ORDER BY id only'],0,'The first indexed value is status.']),
]

export const springPractice = [
  lesson('configuration','Set Defaults with External Configuration',
    'Move a configurable page size out of controller logic. A configuration property can have a default. Validate the value at construction so a bad deployment fails before requests arrive.',
    `package learning.tasks;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class PageSettings {
  public final int size;
  public PageSettings(@Value("\${tasks.page-size:20}") int size) {
    if (size < 1 || size > 100) throw new IllegalArgumentException("Page size");
    this.size = size;
  }
}`,
    'Add PageSettings.java under the application package. The default is 20. Set tasks.page-size=50 in application.properties and restart to use 50. The constructor rejects 101.',
    'Write plain JUnit tests for new PageSettings(1), 100, 0 and 101. Then verify the default separately with a Spring context.',
    ['Which test verifies the default property binding?', ['Only new PageSettings(20)','A context test without an override','A database query'],1,'Calling the constructor directly bypasses Spring property resolution.']),
  lesson('errors','Return a Consistent Missing-Task Response',
    'Use controller advice to map one domain exception to a predictable HTTP response. Do not expose stack traces or database messages in a public error body.',
    `package learning.tasks;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

class MissingTask extends RuntimeException {}

@RestControllerAdvice
class TaskErrors {
  @ExceptionHandler(MissingTask.class)
  ProblemDetail missing() {
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.NOT_FOUND, "Task does not exist");
  }
}`,
    'When a handler throws MissingTask, Spring uses the ProblemDetail status for the HTTP response. Other exceptions retain their own handling. Keep this advice under the application package.',
    'Add a GET handler for a task ID. Throw MissingTask for an absent ID and use MockMvc to verify 404, $.status and $.detail. Confirm that an existing ID still returns 200.',
    ['Which condition should trigger this handler?', ['Malformed JSON','Any runtime exception','MissingTask'],2,'The exception annotation limits the handler to the chosen type and its subclasses.']),
]

export const aiPractice = [
  lesson('rubric','Evaluate Answers with a Fixed Rubric',
    'Choose examples and scoring rules before comparing generated solutions. Keep a few inputs out of the prompt so the evaluation also tests generalization.',
    `Task: preserve internal whitespace and reject blank titles.
A: trim, then collapse repeated spaces
B: check null and isBlank, then strip
Cases: null, "   ", " Fix  API ", "Clean"
Pass rule: correct result or specified exception on every case.`,
    'A changes the double space in the third case and may accept an empty result. B preserves both spaces. Run the checks in the target language before choosing B.',
    'Add a tab-only case and a title containing an internal tab. Record expected values before running either candidate. Explain why a high average cannot excuse a required case failing.',
    ['When should the pass rule be fixed?', ['Before comparing results','After choosing a favorite','Only after release'],0,'A stable rule makes comparisons reproducible.']),
  lesson('minimal-change','Review a Minimal Patch',
    'Limit an AI-assisted edit to the smallest change that meets the requirement. Unrelated restructuring increases review work and can hide a change in behavior.',
    `Requirement: reject negative minutes. Preserve zero.
Before: return minutes / 60;
Proposed: if (minutes <= 0) throw new IllegalArgumentException();
          return Math.round(minutes / 60.0f);
Checks: -1 throws, 0 -> 0, 59 -> 0, 60 -> 1`,
    'The proposed guard rejects zero. Rounding also turns 59 minutes into one hour. Keep integer division and add only the negative-input guard.',
    'Write the revised Java method. Add checks for 119 and 120. Ask a reviewer to match each changed line to the requirement.',
    ['Which test isolates the rounding regression?', ['-1','59','60'],1,'Integer division gives zero for 59 while rounding gives one.']),
]

export const gitPractice = [
  lesson('ignore','Keep Generated Files Out of Commits',
    'A project can regenerate build reports from source. Ignore those reports by path and keep a small sample file when teammates need an example.',
    `# Add these two lines to .gitignore
reports/*
!reports/example.txt

# Then run in a practice repository
git check-ignore -v reports/debug.txt
git status --short --ignored`,
    'The first pattern matches files under reports. The later exception makes example.txt eligible for tracking. Already tracked files stay tracked when an ignore rule changes.',
    'Create reports/example.txt and reports/debug.txt. Run git add --dry-run reports/ and check which file would be staged.',
    ['What happens to a tracked report after adding an ignore pattern?', ['It is removed','It remains tracked','Git creates a new branch'],1,'Ignore patterns govern discovery of untracked paths.']),
  lesson('ranges','Compare a Feature Branch with Its Base',
    'A branch may be behind main while containing its own changes. A three-dot diff starts at the common ancestor and shows what the feature introduced.',
    `git log --oneline main..feature
git diff --stat main...feature
git diff --check main...feature`,
    'Use branches called main and feature in a practice repository. The log lists commits reachable only from feature relative to main. The stat summarizes changed paths. The final command checks whitespace problems in the patch.',
    'Commit one change on each branch after they diverge. Compare git diff main feature with git diff main...feature and identify which one includes the main-only change.',
    ['Where does the three-dot diff start?', ['The newest tag','The first commit','The merge base'],2,'The merge base represents the common history used for this comparison.']),
]

export const linuxPractice = [
  lesson('streams','Separate Output from Diagnostics',
    'A script can produce a valid table and a warning at the same time. Standard output is stream 1. Diagnostics normally use stream 2 so another command can process the table safely.',
    `report() {
  printf 'subject,minutes\\nSQL,25\\n'
  printf 'Skipped one blank line\\n' >&2
}
report | wc -l`,
    'The terminal shows the warning while wc counts only the header and data row. With report 2>&1 | wc -l the warning enters the pipe and the count becomes three.',
    'Run both commands in Bash. Add another data row and predict the two counts before repeating.',
    ['Which stream does a plain pipe connect?', ['Standard output','Standard error','Both by default'],0,'The pipe reads stream 1 unless you redirect additional streams.']),
  lesson('fields','Aggregate Columns with awk',
    'For simple comma-separated input with no escaped commas, awk can group rows without loading the whole file. Each distinct key needs one running total.',
    `printf 'topic,min\\nSQL,10\\nJava,20\\nSQL,15\\n' |
  awk -F, 'NR > 1 { total[$1] += $2 }
    END { for (k in total) print k, total[k] }' |
  sort`,
    'NR skips the header. The first SQL row starts the total at 10 and the last raises it to 25. Sorting gives Java 20 followed by SQL 25 in a typical English locale.',
    'Add two rows for Linux and reject negative values. For quoted commas, switch to a CSV-aware parser and explain the difference.',
    ['Why use END?', ['It deletes the input','It runs after all rows are processed','It skips blank rows'],1,'The final totals are available after the last record.']),
]

export const networkPractice = [
  lesson('cache','Validate a Cached Representation',
    'An ETag identifies a particular representation of a resource. A client that already has the body can send its tag to check whether the stored copy is still usable.',
    `GET /lessons/42 HTTP/1.1
Host: example.test
If-None-Match: "lesson-v3"

HTTP/1.1 304 Not Modified
ETag: "lesson-v3"`,
    'This is a sample exchange. A matching validator lets the client reuse the stored body. A changed representation normally returns 200 with the new content and validator.',
    'Draw a sequence for a cold request, a revalidation and a new version. Label the responses that transfer a body.',
    ['What does the client reuse after 304?', ['An empty body','The cached representation','A new DNS record'],1,'A 304 response validates a previously stored representation.']),
  lesson('retry','Budget Time Across Retries',
    'Retries consume the same user-visible deadline as the original attempt. Retry only transient failures when repeating the operation is safe. Leave room for backoff and response handling.',
    `Deadline: 2000 ms
GET attempt 1: timeout after 700 ms
Backoff: 200 ms
GET attempt 2: timeout after 700 ms
Remaining: 400 ms`,
    'A third full attempt cannot fit. A client can stop or shorten the last attempt within the remaining budget. A non-idempotent write needs a separate deduplication strategy.',
    'Reserve 150 ms for rendering and recompute the remaining budget. Decide whether to retry a 404 and a temporary 503 with Retry-After: 5.',
    ['How much remains before reserving rendering time?', ['400 ms','600 ms','1100 ms'],0,'Subtract both 700 ms attempts and the 200 ms backoff.']),
]

export const webPractice = [
  lesson('media','Respect Reduced Motion Preferences',
    'A short transition can help show focus. Users who prefer less movement should still receive an equally clear focus indicator.',
    `button:focus-visible { outline: 3px solid navy; }
@media (prefers-reduced-motion: no-preference) {
  button { transition: transform 150ms ease; }
  button:hover { transform: translateY(-2px); }
}`,
    'The outline is always available. The movement is enabled only when the browser reports no reduced-motion preference. Keyboard users can follow focus without relying on hover.',
    'Add the styles to a page with two buttons. Emulate reduced motion in browser developer tools. Tab across both controls and compare pointer interaction.',
    ['What remains active with reduced motion?', ['The hover movement','The transition','The focus outline'],2,'The outline sits outside the conditional block.']),
  lesson('images','Reserve Space for Responsive Images',
    'An image that loads after the text can push controls down the page. Width and height attributes give the browser an aspect ratio before it receives the image.',
    `<img src="workshop.jpg" width="1200" height="800"
     alt="Students pairing at a laptop">
<style>
  img { max-width: 100%; height: auto; }
</style>`,
    'Use a local 1200 by 800 photograph. At a container width of 600 pixels the image should occupy 600 by 400 pixels. The ratio stays 3 to 2.',
    'Replace the photo with a 1600 by 900 image and update the attributes. Predict the rendered height at a width of 320 pixels. Check it in responsive mode.',
    ['What height matches a 320-pixel wide 16:9 image?', ['180 pixels','240 pixels','320 pixels'],0,'Multiply 320 by 9 and divide by 16.']),
]

export const jsPractice = [
  lesson('groups','Group Records with Map',
    'A Map accepts dynamic keys without mixing your data with inherited object properties. Store one running total per subject and treat a missing key as zero.',
    `const rows = [['SQL', 10], ['Java', 20], ['SQL', 15]]
const totals = new Map()
for (const [topic, minutes] of rows) {
  totals.set(topic, (totals.get(topic) ?? 0) + minutes)
}
console.log(totals.get('SQL'), totals.size)`,
    'Run this in the playground. SQL appears twice, so its total becomes 25. There are two distinct subjects. The nullish fallback handles a key seen for the first time.',
    'Add a zero-minute subject and a repeated Java row. Print each total and verify the number of keys.',
    ['What does Map.size count?', ['All rows','Distinct keys','The sum of minutes'],1,'Setting an existing key replaces its value without adding another key.']),
  lesson('immutability','Update a Nested Record Safely',
    'A new array can still contain references to the original objects. Copy each changed object while reusing unchanged ones when you need to preserve a previous state.',
    `const tasks = [{id: 1, done: false}, {id: 2, done: false}]
const next = tasks.map(task =>
  task.id === 2 ? {...task, done: true} : task
)
console.log(tasks[1].done, next[1].done)
console.log(tasks[0] === next[0])`,
    'The original second task remains false. The new second task is true. The first object is shared because its fields did not change. Spread copies only one level.',
    'Add a nested owner object. Update its name in the new list without changing the original owner. Test both identities with strict equality.',
    ['Which operation copies the changed task?', ['Reading task.id','The spread in the object literal','Checking equality'],1,'The object literal builds a new record and overrides done.']),
]

export const pythonPractice = [
  lesson('generators','Stream Valid Study Times',
    'A generator yields one item at a time. This lets a consumer sum values without constructing a second list. Once exhausted, the same generator cannot restart itself.',
    `def valid_minutes(rows):
    for text in rows:
        if text.isdecimal():
            yield int(text)

values = valid_minutes(["10", "", "-1", "25"])
print(sum(values))
print(sum(values))`,
    'The first result is 35. Empty and negative strings fail the decimal check. The second sum is zero because the generator has already been consumed.',
    'Accept surrounding spaces using strip(). Test the value " 15 " and create a fresh generator to repeat the calculation.',
    ['What does yield do?', ['Ends the whole script','Returns a list immediately','Produces a value and suspends execution'],2,'The next request resumes the generator after yield.']),
  lesson('records','Model Immutable Data with dataclasses',
    'Use a dataclass when several values travel together. A frozen record prevents accidental field reassignment. Validate the values explicitly because annotations alone do not enforce them.',
    `from dataclasses import dataclass

@dataclass(frozen=True)
class Session:
    subject: str
    minutes: int

    def __post_init__(self):
        if self.minutes < 0:
            raise ValueError("negative time")

print(Session("SQL", 25).minutes)`,
    'The generated initializer stores both values and calls __post_init__. A valid record prints 25. A negative value raises ValueError before the caller receives the record.',
    'Reject blank subjects. Test zero minutes, a negative value and a whitespace-only subject. Decide whether a non-integer duration should be accepted.',
    ['Where is the negative duration rejected?', ['__post_init__','The type annotation','The print call'],0,'The explicit conditional performs the validation.']),
]
