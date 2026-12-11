import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createTutorHandler } from './tutor.mjs'

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

async function loadAssets(dist) {
  const assets = new Map()
  for (const entry of await readdir(dist, { withFileTypes: true, recursive: true })) {
    const type = contentTypes[extname(entry.name)]
    if (!entry.isFile() || !type) continue
    const file = join(entry.parentPath, entry.name)
    const url = file.slice(dist.length).split(process.platform === 'win32' ? '\\' : '/').join('/')
    const { size } = await stat(file)
    assets.set(url, { file, size, type })
  }
  if (!assets.has('/index.html')) throw new Error('Production build is missing. Run npm run build:server first.')
  return assets
}

export async function createProductionServer(dist = fileURLToPath(new URL('../dist-server', import.meta.url)), tutorOptions) {
  const assets = await loadAssets(dist)
  const tutor = createTutorHandler(tutorOptions)
  return createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.setHeader('X-Frame-Options', 'DENY')
    response.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
    response.setHeader('Cache-Control', 'no-store')

    const send = (status, body, type = 'text/plain; charset=utf-8') => {
      response.writeHead(status, { 'Content-Type': type })
      response.end(request.method === 'HEAD' ? undefined : body)
    }

    let pathname
    try {
      pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    } catch {
      return send(400, 'Invalid URL')
    }
    if (pathname === '/api/tutor') return tutor(request, response)
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD')
      return send(405, 'Method not allowed')
    }

    if (pathname === '/healthz') return send(200, '{"status":"ok"}', 'application/json')
    const asset = assets.get(pathname === '/' ? '/index.html' : pathname)
    if (!asset) return send(404, 'Not found')

    response.writeHead(200, {
      'Content-Type': asset.type,
      'Content-Length': asset.size,
      'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
    if (request.method === 'HEAD') return response.end()
    try {
      await pipeline(createReadStream(asset.file), response)
    } catch (error) {
      if (!request.destroyed) console.error('Asset request failed', error)
    }
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT ?? 3000)
  const host = process.env.HOST ?? '0.0.0.0'
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.')
  const server = await createProductionServer()
  server.listen(port, host, () => console.log(`CodeKarke AI listening on ${host}:${port}`))
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => server.close())
  }
}
