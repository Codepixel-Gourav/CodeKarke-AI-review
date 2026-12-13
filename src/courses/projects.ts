export interface ProjectDefinition {
  title: string
  goal: string
  milestones: [string, string][]
  checks: string
}

export const projects: Record<string, ProjectDefinition> = {
  'core-java': {
    title: 'Build a command-line expense tracker',
    goal: 'Record expenses, summarize them by category and preserve them between runs.',
    milestones: [
      ['model', 'Model an expense with a date, category and amount in whole paise. Reject blank categories and amounts below one paisa.'],
      ['commands', 'Add commands to record and list expenses. Keep prompting after invalid input.'],
      ['summary', 'Group expenses by category and print totals in a stable order.'],
      ['storage', 'Persist expenses with JDBC and verify that restarting the app restores the data.'],
    ],
    checks: 'Add two Food expenses of 1,250 and 750 paise and one Travel expense of 5,000 paise. Expect Food = 2,000 and Travel = 5,000. Restart and confirm the totals match. Try recording zero and verify the totals stay the same.',
  },
  sql: {
    title: 'Build a support-ticket report',
    goal: 'Use a local SQLite database to report ticket counts by assignee, including unassigned tickets.',
    milestones: [
      ['schema', 'Create a users table and a tickets table with a nullable assignee ID. Seed two users and three tickets.'],
      ['filter', 'List open tickets from oldest to newest, with ID as the tie-breaker.'],
      ['join', 'Use a LEFT JOIN and GROUP BY to count tickets by assignee and label unassigned tickets.'],
      ['transaction', 'Reassign a ticket inside a transaction, verify the report, then roll back and verify the original counts.'],
    ],
    checks: 'Seed two tickets assigned to one user and one unassigned ticket. Expect counts of 2 and 1. Reassign the unassigned ticket to the second user and confirm the unassigned count disappears until you roll back.',
  },
  'spring-boot': {
    title: 'Build and test a task API',
    goal: 'Create a Spring Boot API that accepts task titles and returns predictable JSON and HTTP status codes.',
    milestones: [
      ['create', 'Implement POST /tasks. Return 201 with a generated ID and the trimmed title.'],
      ['read', 'Implement GET /tasks and GET /tasks/{id} using an in-memory store.'],
      ['errors', 'Return 400 for null or blank titles and 404 for unknown IDs.'],
      ['tests', 'Add MockMvc tests for creation, fetching, invalid titles and unknown IDs.'],
    ],
    checks: 'Create a task with a title padded by spaces. Fetch its ID and compare the trimmed title. Then try a blank title and an unknown ID. Run the project’s Maven test command.',
  },
  'ai-assisted-development': {
    title: 'Deliver a reviewed AI-assisted change',
    goal: 'Improve a small task-list project and leave a change another developer can verify.',
    milestones: [
      ['requirements', 'Write observable requirements for normalizing a task title, including null and whitespace-only input.'],
      ['review', 'Review a proposed implementation against the requirements. Record one risk or missing case and how you addressed it.'],
      ['verify', 'Run automated checks for a normal title, blank input, null and preserved internal spaces.'],
      ['handoff', 'Write a change summary with the behavior change, verification command and result.'],
    ],
    checks: 'Temporarily break trimming and show that a check fails. Restore the implementation and confirm the checks pass. Make sure your summary gives a teammate enough information to rerun them.',
  },
  'git': {
    title: 'Document a change with Git',
    goal: 'Create a reviewable change in a local practice repository.',
    milestones: [
      ['snapshot', 'Make an initial commit with two notes.'],
      ['branch', 'Add a third note on a new branch and review its diff.'],
      ['revert', 'Fast-forward main, revert the change and explain the history.'],
    ],
    checks: 'Show the three commits with git log and verify that the final file matches the initial snapshot.',
  },
  'linux': {
    title: 'Build a shell status report',
    goal: 'Summarize status lines in a local text file using shell tools.',
    milestones: [
      ['fixture', 'Create a file with passing and failing status lines.'],
      ['report', 'Filter exact failures and save the count to a report.'],
      ['verify', 'Check the report with zero, one and multiple failures.'],
    ],
    checks: 'A file with two exact failed lines and one failed-later line should report two failures.',
  },
  'networking': {
    title: 'Write a service diagnosis runbook',
    goal: 'Explain how to distinguish transport failure, missing endpoints and healthy responses.',
    milestones: [
      ['health', 'Run your own local service and record the health response.'],
      ['missing', 'Request an unknown endpoint and record its HTTP status.'],
      ['stopped', 'Stop the service and compare curl output with the HTTP failure.'],
    ],
    checks: 'Record the command, observed result and next diagnostic action for each case.',
  },
  'web': {
    title: 'Build an accessible workshop page',
    goal: 'Create a responsive schedule and a labelled registration form.',
    milestones: [
      ['markup', 'Use main, headings and semantic sections for the schedule.'],
      ['layout', 'Build a card grid that fits at 320px and desktop widths.'],
      ['forms', 'Add a keyboard-friendly form with labelled required fields.'],
    ],
    checks: 'Tab through the page at mobile width and submit with an empty field to check focus and validation.',
  },
  'javascript': {
    title: 'Build a task summary module',
    goal: 'Manage task records and derive open and completed totals.',
    milestones: [
      ['model', 'Represent tasks with a title and a completed flag.'],
      ['summary', 'Write functions to list open titles and count completed tasks.'],
      ['testing', 'Check empty, all-complete and mixed fixtures.'],
    ],
    checks: 'For one completed task and two open tasks, assert a completed count of one and an open count of two.',
  },
  'python': {
    title: 'Build a study time report',
    goal: 'Read study sessions from CSV and total minutes per topic.',
    milestones: [
      ['fixture', 'Create a UTF-8 CSV file with topic and minutes columns.'],
      ['group', 'Read with DictReader and accumulate minutes by topic.'],
      ['errors', 'Report missing columns and invalid minutes with useful messages.'],
    ],
    checks: 'Two Java rows of 15 and 30 minutes and one SQL row of 20 minutes should print Java 45 and SQL 20.',
  },
}
