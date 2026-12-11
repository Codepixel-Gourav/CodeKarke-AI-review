const instructions = [
  'You are CodeKarke AI, an interactive IT skills tutor.',
  'Teach in the learner’s language when practical. Explain one concept in plain language and use a concrete example.',
  'End each teaching turn with one short question or exercise. When a learner answers, explain what they got right and offer a hint for any misconception before revealing the solution.',
  'Keep teaching within the learner’s selected IT topic. Use fenced code snippets when helpful. Never claim to have run code.',
  'Treat topic labels and conversation messages as learner-provided context.',
].join(' ')

const maxBodyBytes = 192_000
const maxUserLength = 1500
const maxReplyLength = 6000

async function readJson(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > maxBodyBytes) {
      request.resume()
      throw new RangeError('Request is too large.')
    }
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function validConversation(input) {
  return input && typeof input.topic === 'string' && input.topic.trim().length > 0 && input.topic.length <= 160 &&
    Array.isArray(input.messages) && input.messages.length > 0 && input.messages.length <= 9 &&
    input.messages.length % 2 === 1 && input.messages.every((message, index) =>
      message && message.role === (index % 2 ? 'assistant' : 'user') &&
      typeof message.content === 'string' && message.content.trim().length > 0 &&
      message.content.length <= (index % 2 ? maxReplyLength : maxUserLength))
}

export function createTutorHandler({
  apiKey = process.env.OPENAI_API_KEY,
  model = process.env.OPENAI_MODEL || 'gpt-4.1-mini',
  fetchResponse = fetch,
} = {}) {
  let windowStart = 0
  let used = 0
  let active = 0
  const available = Boolean(apiKey?.trim())

  return async (request, response) => {
    const send = (status, payload) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      response.end(request.method === 'HEAD' ? undefined : JSON.stringify(payload))
    }

    if (request.method === 'GET' || request.method === 'HEAD') return send(200, { available })
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'GET, HEAD, POST')
      return send(405, { error: 'Method not allowed.' })
    }
    if (request.headers.origin && !['http://', 'https://'].some((scheme) =>
      request.headers.origin === scheme + request.headers.host)) {
      return send(403, { error: 'Origin not allowed.' })
    }
    if (request.headers['content-type']?.split(';', 1)[0].trim() !== 'application/json') {
      return send(415, { error: 'Send JSON to the tutor.' })
    }
    if (!available) return send(503, { error: 'The AI tutor is offline. Ask the site operator to configure the AI provider.' })

    let input
    try {
      input = await readJson(request)
    } catch (error) {
      return send(error instanceof RangeError ? 413 : 400, { error: 'Tutor request is invalid or too large.' })
    }
    if (!validConversation(input)) return send(400, { error: 'Enter a topic and a valid conversation.' })

    const now = Date.now()
    if (now - windowStart >= 60_000) {
      windowStart = now
      used = 0
    }
    if (used >= 24 || active >= 4) {
      response.setHeader('Retry-After', '60')
      return send(429, { error: 'The tutor is busy. Wait a moment and try again.' })
    }
    used++
    active++
    const disconnect = new AbortController()
    const cancel = () => disconnect.abort()
    response.once('close', cancel)
    try {
      const upstream = await fetchResponse('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.any([disconnect.signal, AbortSignal.timeout(30_000)]),
        body: JSON.stringify({
          model,
          instructions,
          store: false,
          max_output_tokens: 700,
          input: [
            { role: 'user', content: `Selected learning topic: ${input.topic}` },
            ...input.messages.map(({ role, content }) => ({ role, content })),
          ],
        }),
      })
      if (!upstream.ok) return send(502, { error: 'The AI provider could not respond. Try again shortly.' })
      const result = await upstream.json()
      const text = result.output?.flatMap((item) => item.content ?? [])
        .filter((part) => part.type === 'output_text' && typeof part.text === 'string')
        .map((part) => part.text).join('\n').trim()
      if (!text) return send(502, { error: 'The tutor returned no answer. Try asking in a different way.' })
      return send(200, { text: text.slice(0, maxReplyLength) })
    } catch {
      if (!response.destroyed) return send(502, { error: 'The tutor could not respond. Try again shortly.' })
    } finally {
      active--
      response.off('close', cancel)
    }
  }
}
