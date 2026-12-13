import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

const base = new URL(process.env.SMOKE_BASE_URL ?? 'http://127.0.0.1:8080')
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
  throw new Error('The smoke-load check is limited to a loopback server.')
}

const requestCount = 500
const concurrency = 25
const paths = ['/', '/healthz', '/api/tutor']
const results = Object.fromEntries(paths.map((path) => [path, []]))
let next = 0

async function worker() {
  while (next < requestCount) {
    const path = paths[next++ % paths.length]
    const start = performance.now()
    const response = await fetch(new URL(path, base), {
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    })
    assert.equal(response.status, 200, path)
    if (path === '/') {
      assert.match(await response.text(), /id="root"/)
    } else {
      const body = await response.json()
      if (path === '/healthz') assert.equal(body.status, 'ok')
      else assert.equal(typeof body.available, 'boolean')
    }
    results[path].push(performance.now() - start)
  }
}

await Promise.all(Array.from({ length: concurrency }, worker))
for (const [path, durations] of Object.entries(results)) {
  durations.sort((a, b) => a - b)
  const p95 = durations[Math.ceil(durations.length * 0.95) - 1]
  console.log(`${path}: ${durations.length} successful requests, p95 ${p95.toFixed(1)} ms`)
}
