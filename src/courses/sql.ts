import { lesson } from './guided'

export const sql = [
  lesson('select', 'Select and Filter Rows',
    'SELECT chooses columns and WHERE filters rows. Run these examples in SQLite. Create the sample table once, then reuse it in the following chapters.',
    `CREATE TABLE tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL
);
INSERT INTO tasks VALUES
  (1, 'Review code', 'open'),
  (2, 'Run tests', 'done'),
  (3, 'Write notes', 'open');

SELECT title
FROM tasks
WHERE status = 'open'
ORDER BY id;`,
    'The query returns Review code and Write notes, in that order.',
    'Return both id and title for completed tasks. Then write a query that returns all three tasks ordered by title.',
    ['Which clause filters rows?', ['SELECT', 'WHERE', 'ORDER BY'], 1, 'WHERE keeps rows whose condition is true.']),
  lesson('joins', 'Combine Tables with Joins',
    'A join matches rows using the ON condition. INNER JOIN returns matching rows. LEFT JOIN also keeps rows from the left table when the right table has no match.',
    `CREATE TABLE task_owners (
  task_id INTEGER PRIMARY KEY REFERENCES tasks(id),
  owner TEXT NOT NULL
);
INSERT INTO task_owners VALUES (1, 'Asha'), (2, 'Ravi');

SELECT tasks.title, task_owners.owner
FROM tasks
LEFT JOIN task_owners ON tasks.id = task_owners.task_id
ORDER BY tasks.id;`,
    'The result contains Review code / Asha, Run tests / Ravi and Write notes / NULL.',
    'Compare the result with INNER JOIN. Then find unassigned tasks with WHERE task_owners.task_id IS NULL.',
    ['Which join includes Write notes?', ['INNER JOIN', 'LEFT JOIN', 'Both joins'], 1, 'LEFT JOIN keeps the left-side task even without an owner row.']),
  lesson('aggregates', 'Group and Summarize',
    'GROUP BY forms groups. COUNT(*) counts rows in each group. WHERE filters rows before grouping and HAVING filters groups after aggregation.',
    `SELECT status, COUNT(*) AS total
FROM tasks
GROUP BY status
HAVING COUNT(*) >= 2
ORDER BY status;`,
    'The only result is open / 2 because the done group contains one row.',
    'Remove HAVING and confirm both statuses appear. Use LEFT JOIN to count assigned tasks and explain the difference between COUNT(*) and COUNT(task_owners.owner).',
    ['Which clause filters by a group count?', ['WHERE', 'HAVING', 'ORDER BY'], 1, 'HAVING can use COUNT to decide which groups are returned.']),
  lesson('transactions', 'Change Data with Transactions',
    'INSERT adds rows, UPDATE changes them and DELETE removes them. A transaction groups changes so you can confirm them with COMMIT or undo them with ROLLBACK.',
    `BEGIN;
UPDATE tasks SET status = 'done' WHERE id = 1;
SELECT status FROM tasks WHERE id = 1;
ROLLBACK;
SELECT status FROM tasks WHERE id = 1;`,
    'The first SELECT reads done inside the transaction. After ROLLBACK, the second reads open.',
    'Build a task report with a status filter, an owner join and counts per owner. Then use a transaction to assign a previously unassigned task and verify the report before committing.',
    ['What undoes a change in the current transaction?', ['COMMIT', 'ROLLBACK', 'SELECT'], 1, 'ROLLBACK discards the current transaction’s uncommitted changes.']),
]
