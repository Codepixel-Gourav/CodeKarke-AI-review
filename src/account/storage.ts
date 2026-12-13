import { account } from './client'

type Row = { slot: string, payload: string, revision: string }

export class ProgressStore {
  private rows = new Map<string, Row>()
  private confirmed = new Map<string, string>()
  private writing = new Set<string>()
  private failures = new Map<string, Row>()

  get pending() { return this.writing.size }
  get failed() { return this.failures.size > 0 }

  constructor(readonly learner: string, rows: Row[], private notify: () => void) {
    for (const row of rows) {
      this.rows.set(row.slot, row)
      this.confirmed.set(row.slot, row.revision)
    }
  }

  getItem(slot: string) {
    return this.rows.get(slot)?.payload ?? null
  }

  setItem(slot: string, payload: string) {
    if (this.rows.get(slot)?.payload === payload) return
    this.rows.set(slot, { slot, payload, revision: crypto.randomUUID() })
    if (!this.failures.has(slot)) void this.flush(slot)
  }

  retry() {
    for (const slot of [...this.failures.keys()]) void this.flush(slot)
  }

  private async flush(slot: string) {
    if (this.writing.has(slot)) return
    this.writing.add(slot)
    const attempt = this.failures.get(slot)
    this.failures.delete(slot)
    this.notify()
    let row = attempt ?? this.rows.get(slot)!
    try {
      if (attempt) {
        // A lost response can mean the server committed our write. Only
        // acknowledge our own revision, never adopt a different tab's edit.
        const snapshot = await account()
        if (snapshot.profile?.id !== this.learner) throw Error('Session changed')
        const remote = snapshot.rows?.find(item => item.slot === slot)
        if (remote?.revision === attempt.revision && remote.payload === attempt.payload) {
          this.confirmed.set(slot, attempt.revision)
        }
      }
      // Changes to the same record during a request collapse into the latest value.
      while (this.rows.get(slot)?.revision !== this.confirmed.get(slot)) {
        row = this.rows.get(slot)!
        await account('/progress', { ...row, previous: this.confirmed.get(slot) }, this.learner)
        this.confirmed.set(slot, row.revision)
      }
    } catch {
      this.failures.set(slot, row)
    } finally {
      this.writing.delete(slot)
      this.notify()
    }
  }
}

export let active: ProgressStore | null = null
export function activate(store: ProgressStore | null) { active = store }
export function progressStorage() { return active ?? localStorage }
