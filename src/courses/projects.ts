export const projects = {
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
} as const
