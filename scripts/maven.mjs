import { spawnSync } from 'node:child_process'

const windows = process.platform === 'win32'
const goal = process.argv[2]
if (!['test', 'package'].includes(goal)) throw new Error('Expected test or package')
const args = goal === 'test' ? ['test'] : ['-Pstandalone', 'clean', 'package']
const result = spawnSync(windows ? 'mvnw.cmd' : 'sh', [
  ...(windows ? [] : ['./mvnw']), '-B', ...args,
], { shell: windows, stdio: 'inherit' })
if (result.error) console.error(result.error.message)
process.exitCode = result.status ?? 1
