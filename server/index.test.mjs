import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { createProductionServer } from './index.mjs'

test('serves the root production build, asset headers and health endpoint', async (t) => {
  const server = await createProductionServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())))
  const root = new URL(`http://127.0.0.1:${server.address().port}`)

  const homepage = await fetch(root)
  assert.equal(homepage.status, 200)
  assert.equal(homepage.headers.get('cache-control'), 'no-cache')
  assert.equal(homepage.headers.get('x-content-type-options'), 'nosniff')
  assert.match(homepage.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  const scriptPath = (await homepage.text()).match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(scriptPath)
  const script = await fetch(new URL(scriptPath, root), { method: 'HEAD' })
  assert.equal(script.status, 200)
  assert.match(script.headers.get('cache-control'), /immutable/)
  assert.match(script.headers.get('content-type'), /^text\/javascript/)
  assert.equal(await script.text(), '')
  assert.deepEqual(await (await fetch(new URL('/healthz', root))).json(), { status: 'ok' })
  assert.equal((await fetch(new URL('/missing.js', root))).status, 404)
  const method = await fetch(root, { method: 'POST' })
  assert.equal(method.status, 405)
  assert.equal(method.headers.get('allow'), 'GET, HEAD')
})
