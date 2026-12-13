export type Profile = { id: string, username: string, name: string, goal: string, google?: boolean }
export type Snapshot = { code?: string, profile?: Profile, rows?: { slot: string, payload: string, revision: string }[] }

export async function account<T = Snapshot>(action = '', input?: unknown, learner = 'guest'): Promise<T> {
  const response = await fetch('/api/account' + action, {
    method: action ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Student': learner },
    body: JSON.stringify(input),
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) {
    if (action.startsWith("/courses/")) throw Error(response.status === 409 ? "Another edit was saved. Reload before publishing." : "Check the course ID and complete every lesson, quiz and project field. Each question needs distinct answers.")
    if (action === '/reset' && [400, 401].includes(response.status)) throw Error('Invalid username or recovery code.')
    if (action === '/recovery-code' && response.status === 401) throw Error('Check your current password or sign in again.')
    if (action === '/judge/submit' && response.status === 422) throw Error('Execution stopped. Check syntax, time limit and integer return value.')
    if (action === '/judge/submit' && response.status === 503) throw Error('Server runner unavailable. Contact the operator.')
    if (response.status === 409) throw Error('Username already taken.')
    if (response.status === 429) throw Error('Too many attempts. Try again in a minute.')
    if (response.status === 401) throw Error(action === '/login' ? 'Incorrect username or password.' : 'Session expired. Please reload.')
    throw Error('Account service unavailable. Check the Spring Boot server.')
  }
  return response.headers.get('content-type')?.includes('application/json') ? response.json() : {} as T
}
