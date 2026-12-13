// Bounded read-only smoke test of an isolated local Spring Boot instance.
import { performance } from 'node:perf_hooks'
const base = 'http://127.0.0.1:4196'
const paths = ['/', '/healthz', '/api/account', '/api/courses']
const times = []
let failures = 0
const start = performance.now()
await Promise.all(Array.from({length:20}, async (_,worker) => {
  for (let i=0;i<20;i++) {
    const before = performance.now()
    try {
      const response = await fetch(base+paths[(worker+i)%paths.length], {
        signal: AbortSignal.timeout(10000), redirect:'error',
      })
      if (!response.ok || !(await response.arrayBuffer()).byteLength) failures++
    } catch { failures++ }
    times.push(performance.now()-before)
  }
}))
times.sort((a,b)=>a-b)
console.log({clients:20,requests:times.length,failures,p95ms:Math.ceil(times[379]),seconds:(performance.now()-start)/1000})
if (failures) process.exitCode = 1
